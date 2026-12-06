/**
 * Source of the script that runs inside YouTube pages. It is plain ES2019 kept as a string because
 * Hermes does not keep function source for `toString()`; `buildFilterScript` fills in the config.
 * Tests execute this exact text in jsdom.
 *
 * Responsibilities (all inside the page, independent of the app's JavaScript thread):
 * - Exit immediately unless this is the top-level document of an approved YouTube host (never on
 *   sign-in, external or unvalidated pages).
 * - Stylesheet: hide known Shorts containers as they are parsed.
 * - Marking: confirm Shorts items by element type or link path and mark their containers; unmark
 *   containers whose content was recycled into ordinary videos.
 * - Click guard: cancel taps on Shorts links and tabs before the website navigates.
 * - Route guard: on a Shorts route (load, pushState, replaceState, popstate) hide the page, pause
 *   media and keep it paused, and tell the app, which navigates away.
 * - Watch marker (only when config.watch is set, iOS): mark <html> on watch pages so the
 *   stylesheet's Open App rule (cosmetic/openAppButton.ts) follows navigation between videos.
 * - Observation: one MutationObserver; added nodes are batched per animation frame and only the
 *   added subtrees are examined (no full-document rescans).
 * - Health: report version, support and counts to the app (throttled); never URLs or titles.
 * - Idempotent: a second injection of the same version only re-checks; a new version replaces the
 *   old instance cleanly.
 *
 * Placeholder: __GOODTUBE_CONFIG__ (JSON). The text must not contain backticks or "${".
 */
export const PAGE_SCRIPT_SOURCE = String.raw`(function (config) {
  'use strict';
  var KEY = '__goodtubeShortsFilter';
  try {
    if (window.top !== window.self) { return; }
    if (location.protocol !== 'https:' || config.hosts.indexOf(location.hostname) === -1) { return; }
  } catch (e) {
    return;
  }

  var existing = window[KEY];
  if (existing && existing.version === config.version) {
    existing.recheck();
    return;
  }
  if (existing && typeof existing.dispose === 'function') {
    existing.dispose();
  }

  var rules = config.rules;
  var HIDDEN = config.hiddenAttribute;
  var BLOCKED = config.blockedAttribute;
  var STYLE_ID = 'goodtube-shorts-style';
  var counts = { items: 0, navigation: 0, channelTabs: 0, unmarked: 0, clicks: 0 };
  var perf = { batches: 0, totalMs: 0, maxMs: 0, nodes: 0 };
  var pending = [];
  var pendingAttributes = [];
  var recheckTargets = [];
  var scheduled = false;
  var healthTimer = null;
  var lastHealth = '';
  var blocked = false;
  var disposed = false;
  var listeners = [];
  var observer = null;
  var originalPush = history.pushState;
  var originalReplace = history.replaceState;
  var tabs = document.getElementsByTagName(rules.channelTabs.tabTagName);
  var containerSelector = rules.containerSelectors.join(',');
  var itemSelector = rules.itemSelectors.join(',');
  var tabMarkerSelector = rules.navigationTab.markerSelectors.join(',');
  var SECTION_CONTAINERS = ['ytm-rich-section-renderer', 'ytm-reel-shelf-renderer', 'grid-shelf-view-model'];

  function now() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  function decodeEscapes(segment) {
    return segment.replace(/%([0-9a-fA-F]{2})/g, function (m, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }

  // JavaScript copy of classifyShortsPath (shorts/shortsUrl.ts); kept in step by tests.
  function classifyPath(pathWithQuery) {
    var end = pathWithQuery.search(/[?#]/);
    var path = end === -1 ? pathWithQuery : pathWithQuery.slice(0, end);
    var raw = path.split('/');
    var segs = [];
    for (var i = 0; i < raw.length; i++) {
      var s = decodeEscapes(raw[i]).toLowerCase();
      if (s === '' || s === '.') { continue; }
      if (s === '..') { segs.pop(); continue; }
      segs.push(s);
    }
    if (segs[0] === 'shorts') { return 'player'; }
    if (segs[0] !== undefined && segs[0].charAt(0) === '@' && segs[1] === 'shorts') { return 'channel-tab'; }
    if (segs[0] !== undefined && ['channel', 'c', 'user'].indexOf(segs[0]) !== -1 && segs[2] === 'shorts') { return 'channel-tab'; }
    return null;
  }

  function linkKind(anchor) {
    var href = anchor.getAttribute('href');
    if (!href) { return null; }
    try {
      var url = new URL(href, location.href);
      if (url.protocol !== 'https:' || config.hosts.indexOf(url.hostname) === -1) { return null; }
      return classifyPath(url.pathname);
    } catch (e) {
      return null;
    }
  }

  function post(message) {
    try {
      var bridge = window.ReactNativeWebView;
      if (!bridge || typeof bridge.postMessage !== 'function') { return false; }
      message.source = 'goodtube-filter';
      message.v = 1;
      bridge.postMessage(JSON.stringify(message));
      return true;
    } catch (e) {
      return false;
    }
  }

  function supportsHas() {
    try { return !!(window.CSS && CSS.supports && CSS.supports('selector(:has(a))')); } catch (e) { return false; }
  }

  // At Android page start the new document may not have a root element yet; the stylesheet is
  // then added by the first batch after the parser creates it.
  function ensureStyle() {
    var parent = document.head || document.documentElement;
    if (!parent || document.getElementById(STYLE_ID)) { return; }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = config.stylesheet;
    parent.appendChild(style);
  }

  function pauseMedia() {
    var media = document.querySelectorAll('video, audio');
    for (var i = 0; i < media.length; i++) {
      try { media[i].pause(); } catch (e) { /* ignore */ }
    }
  }

  // Inline CSSOM styles as well as the stylesheet: they apply even if a page policy refused the
  // stylesheet element.
  function hide(el, property) {
    try { el.style.setProperty(property, property === 'display' ? 'none' : 'hidden', 'important'); } catch (e) { /* ignore */ }
  }

  function unhide(el, property) {
    try {
      if (el.style.getPropertyPriority(property) === 'important') { el.style.removeProperty(property); }
    } catch (e) { /* ignore */ }
  }

  function stylesheetApplied() {
    var style = document.getElementById(STYLE_ID);
    try { return !!(style && style.sheet && style.sheet.cssRules.length > 0); } catch (e) { return false; }
  }

  function setBlocked(kind) {
    var next = kind !== null;
    var root = document.documentElement;
    if (root && next) {
      if (root.getAttribute(BLOCKED) !== kind) { root.setAttribute(BLOCKED, kind); }
      hide(root, 'visibility');
      pauseMedia();
    } else if (root && root.hasAttribute(BLOCKED)) {
      root.removeAttribute(BLOCKED);
      unhide(root, 'visibility');
    }
    if (next && !blocked) {
      post({ type: 'route', kind: kind });
    }
    blocked = next;
  }

  function markWatch() {
    var root = document.documentElement;
    if (!config.watch || !root) { return; }
    var watch = location.pathname === config.watch.path;
    if (watch && !root.hasAttribute(config.watch.attribute)) {
      root.setAttribute(config.watch.attribute, '');
    } else if (!watch && root.hasAttribute(config.watch.attribute)) {
      root.removeAttribute(config.watch.attribute);
    }
  }

  function checkRoute() {
    setBlocked(classifyPath(location.pathname));
    markWatch();
  }

  function isShortsItem(el) {
    if (el.matches(itemSelector)) { return true; }
    return el.tagName === 'A' && linkKind(el) !== null;
  }

  function containsShorts(root) {
    if (root.querySelector(itemSelector)) { return true; }
    var links = root.querySelectorAll(rules.linkSelector);
    for (var i = 0; i < links.length; i++) {
      if (linkKind(links[i]) !== null) { return true; }
    }
    return false;
  }

  function containerFor(item) {
    for (var i = 0; i < rules.containerSelectors.length; i++) {
      var sel = rules.containerSelectors[i];
      var c = item.closest(sel);
      if (!c) { continue; }
      // A section that also holds ordinary videos is not hidden whole; fall through to a card.
      if (SECTION_CONTAINERS.indexOf(sel) !== -1 && c.querySelector('a[href^="/watch"]')) { continue; }
      return c;
    }
    return item.tagName === 'A' ? item : null;
  }

  function mark(el, kind) {
    if (el.hasAttribute(HIDDEN)) { return; }
    el.setAttribute(HIDDEN, kind);
    hide(el, 'display');
    counts[kind === 'navigation' ? 'navigation' : kind === 'channel-tab' ? 'channelTabs' : 'items'] += 1;
  }

  function markItem(item) {
    var container = containerFor(item);
    if (container) { mark(container, 'item'); }
  }

  function processSubtree(root) {
    if (root.nodeType !== 1) { return; }
    perf.nodes += 1;
    if (isShortsItem(root)) { markItem(root); }
    var items = root.querySelectorAll(itemSelector);
    for (var i = 0; i < items.length; i++) { markItem(items[i]); }
    var links = root.querySelectorAll(rules.linkSelector);
    for (var j = 0; j < links.length; j++) {
      if (linkKind(links[j]) !== null) { markItem(links[j]); }
    }
    var tabMarkers = root.matches(tabMarkerSelector) ? [root] : root.querySelectorAll(tabMarkerSelector);
    for (var k = 0; k < tabMarkers.length; k++) {
      var navItem = tabMarkers[k].closest(rules.navigationTab.itemSelector);
      if (navItem) { mark(navItem, 'navigation'); }
    }
  }

  // Attribute changes: only the changed element itself is examined, never its subtree.
  function processElement(el) {
    if (el.tagName === 'A') {
      if (linkKind(el) !== null) { markItem(el); }
      return;
    }
    if (el.matches(tabMarkerSelector)) {
      var navItem = el.closest(rules.navigationTab.itemSelector);
      if (navItem) { mark(navItem, 'navigation'); }
    }
  }

  function shortsTabTitles() {
    var titles = {};
    var host = document.querySelector(rules.channelTabs.dataHostSelector);
    try {
      var list = host && host.data && host.data.contents && host.data.contents.singleColumnBrowseResultsRenderer &&
        host.data.contents.singleColumnBrowseResultsRenderer.tabs;
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var r = list[i] && (list[i].tabRenderer || list[i].expandableTabRenderer);
          var url = r && r.endpoint && r.endpoint.commandMetadata && r.endpoint.commandMetadata.webCommandMetadata &&
            r.endpoint.commandMetadata.webCommandMetadata.url;
          if (typeof url === 'string' && typeof r.title === 'string' && classifyPath(url) === 'channel-tab') {
            titles[r.title] = true;
          }
        }
        return titles;
      }
    } catch (e) { /* page data unavailable: fall back below */ }
    for (var j = 0; j < rules.channelTabs.fallbackTitles.length; j++) { titles[rules.channelTabs.fallbackTitles[j]] = true; }
    return titles;
  }

  function syncChannelTabs() {
    if (tabs.length === 0) { return; }
    var titles = shortsTabTitles();
    for (var i = 0; i < tabs.length; i++) {
      var title = tabs[i].getAttribute(rules.channelTabs.titleAttribute);
      if (title !== null && titles[title]) {
        mark(tabs[i], 'channel-tab');
      } else if (tabs[i].getAttribute(HIDDEN) === 'channel-tab') {
        tabs[i].removeAttribute(HIDDEN);
        unhide(tabs[i], 'display');
        counts.unmarked += 1;
      }
    }
  }

  function recheck(container) {
    if (!container.isConnected || container.getAttribute(HIDDEN) !== 'item') { return; }
    if (!containsShorts(container)) {
      container.removeAttribute(HIDDEN);
      unhide(container, 'display');
      counts.unmarked += 1;
    }
  }

  function scheduleHealth() {
    if (healthTimer !== null || disposed) { return; }
    healthTimer = setTimeout(function () {
      healthTimer = null;
      sendHealth(false);
    }, 1000);
  }

  function sendHealth(force) {
    var report = {
      type: 'health',
      version: config.version,
      ok: true,
      has: supportsHas(),
      css: stylesheetApplied(),
      blocked: blocked,
      items: counts.items,
      navigation: counts.navigation,
      channelTabs: counts.channelTabs,
      unmarked: counts.unmarked,
      clicks: counts.clicks,
      batches: perf.batches,
      nodes: perf.nodes,
      maxMs: Math.round(perf.maxMs * 10) / 10,
      totalMs: Math.round(perf.totalMs * 10) / 10
    };
    var key = JSON.stringify([report.items, report.navigation, report.channelTabs, report.unmarked, report.clicks, report.blocked]);
    if (!force && key === lastHealth) { return; }
    if (post(report)) { lastHealth = key; }
  }

  function flush() {
    scheduled = false;
    if (disposed) { return; }
    var start = now();
    ensureStyle();
    checkRoute();
    var nodes = pending;
    pending = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].isConnected) { processSubtree(nodes[i]); }
    }
    var changed = pendingAttributes;
    pendingAttributes = [];
    for (var a = 0; a < changed.length; a++) {
      if (changed[a].isConnected) { processElement(changed[a]); }
    }
    var targets = recheckTargets;
    recheckTargets = [];
    for (var j = 0; j < targets.length; j++) { recheck(targets[j]); }
    syncChannelTabs();
    var spent = now() - start;
    perf.batches += 1;
    perf.totalMs += spent;
    if (spent > perf.maxMs) { perf.maxMs = spent; }
    scheduleHealth();
  }

  function schedule() {
    if (scheduled || disposed) { return; }
    scheduled = true;
    // Before the next paint when visible; a timer when hidden (animation frames pause there).
    if (!document.hidden && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(flush);
    } else {
      setTimeout(flush, 50);
    }
  }

  function onMutations(records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === 'childList') {
        for (var j = 0; j < r.addedNodes.length; j++) {
          if (r.addedNodes[j].nodeType === 1) { pending.push(r.addedNodes[j]); }
        }
        if (r.removedNodes.length && r.target.nodeType === 1) {
          var host = r.target.closest('[' + HIDDEN + '="item"]');
          if (host) { recheckTargets.push(host); }
        }
      } else if (r.type === 'attributes' && r.target.nodeType === 1) {
        pendingAttributes.push(r.target);
        if (r.attributeName === 'href') {
          var marked = r.target.closest('[' + HIDDEN + '="item"]');
          if (marked) { recheckTargets.push(marked); }
        }
      }
    }
    schedule();
  }

  function onClick(event) {
    var target = event.target;
    if (!target || target.nodeType !== 1) { return; }
    var anchor = target.closest('a[href]');
    var shorts = (anchor && linkKind(anchor) !== null) ||
      target.closest(tabMarkerSelector) !== null ||
      target.closest('[' + HIDDEN + ']') !== null;
    if (!shorts) { return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    counts.clicks += 1;
    post({ type: 'blocked-click' });
  }

  function onPlay(event) {
    if (blocked && event.target && typeof event.target.pause === 'function') {
      try { event.target.pause(); } catch (e) { /* ignore */ }
    }
  }

  function listen(target, type, fn) {
    target.addEventListener(type, fn, true);
    listeners.push([target, type, fn]);
  }

  function wrapHistory(original) {
    return function () {
      var result = original.apply(this, arguments);
      try { checkRoute(); } catch (e) { /* ignore */ }
      return result;
    };
  }
  var wrappedPush = wrapHistory(originalPush);
  var wrappedReplace = wrapHistory(originalReplace);

  function dispose() {
    disposed = true;
    if (observer) { observer.disconnect(); }
    for (var i = 0; i < listeners.length; i++) {
      listeners[i][0].removeEventListener(listeners[i][1], listeners[i][2], true);
    }
    listeners = [];
    if (history.pushState === wrappedPush) { history.pushState = originalPush; }
    if (history.replaceState === wrappedReplace) { history.replaceState = originalReplace; }
    if (healthTimer !== null) { clearTimeout(healthTimer); healthTimer = null; }
    var style = document.getElementById(STYLE_ID);
    if (style) { style.remove(); }
    var root = document.documentElement;
    if (root && root.hasAttribute(BLOCKED)) {
      root.removeAttribute(BLOCKED);
      unhide(root, 'visibility');
    }
    if (root && config.watch) { root.removeAttribute(config.watch.attribute); }
    if (window[KEY] === api) { delete window[KEY]; }
  }

  var api = {
    version: config.version,
    recheck: function () {
      if (disposed) { return; }
      // The observer of this instance is already running; no rescan.
      ensureStyle();
      checkRoute();
      sendHealth(true);
    },
    dispose: dispose
  };

  try {
    // Registered first so a concurrent re-injection does not start a second instance; removed
    // again by dispose() if installation fails, so the next injection retries.
    Object.defineProperty(window, KEY, { value: api, configurable: true, enumerable: false, writable: false });
    // The Document node itself is observed: it exists even before the root element.
    observer = new MutationObserver(onMutations);
    observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'class', rules.channelTabs.titleAttribute] });
    history.pushState = wrappedPush;
    history.replaceState = wrappedReplace;
    listen(window, 'popstate', checkRoute);
    listen(document, 'click', onClick);
    listen(document, 'play', onPlay);
    ensureStyle();
    checkRoute();
    // Content parsed before the observer existed (late injection on Android, re-injection).
    if (document.body) { pending.push(document.body); }
    schedule();
    listen(document, 'DOMContentLoaded', function () { sendHealth(true); });
    if (document.readyState !== 'loading') { sendHealth(true); }
  } catch (e) {
    dispose();
    post({ type: 'health', version: config.version, ok: false });
  }
})(__GOODTUBE_CONFIG__);`;
