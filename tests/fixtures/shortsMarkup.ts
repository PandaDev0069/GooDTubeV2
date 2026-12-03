/**
 * Synthetic markup reproducing the structures observed on m.youtube.com on 2026-12-02
 * (docs/research/m2-shorts-investigation.md). IDs and titles are invented; no real account,
 * channel or video data.
 */

const lockup = (id: string) => `
  <ytm-shorts-lockup-view-model class="shortsLockupViewModelHost">
    <a class="shortsLockupViewModelHostEndpoint reel-item-endpoint" href="/shorts/${id}">
      <div class="shortsLockupViewModelHostThumbnailParentContainer"></div>
      <h3 class="shortsLockupViewModelHostMetadataTitle">Short ${id}</h3>
    </a>
  </ytm-shorts-lockup-view-model>`;

export const ordinaryHomeItem = (id: string, title = `Video ${id}`) => `
  <ytm-rich-item-renderer data-test="ordinary-${id}">
    <yt-lockup-view-model>
      <a href="/watch?v=${id}"><h3>${title}</h3></a>
      <yt-lockup-metadata-view-model><a href="/@channel${id}">Channel</a></yt-lockup-metadata-view-model>
    </yt-lockup-view-model>
  </ytm-rich-item-renderer>`;

export const pivotBar = `
  <ytm-pivot-bar-renderer>
    <ytm-pivot-bar-item-renderer data-test="pivot-home"><div class="pivot-bar-item-tab pivot-w2w"></div><div class="pivot-bar-item-title">Home</div></ytm-pivot-bar-item-renderer>
    <ytm-pivot-bar-item-renderer data-test="pivot-shorts"><div class="pivot-bar-item-tab pivot-shorts"></div><div class="pivot-bar-item-title pivot-shorts">Shorts</div></ytm-pivot-bar-item-renderer>
    <ytm-pivot-bar-item-renderer data-test="pivot-subs"><div class="pivot-bar-item-tab pivot-subs"></div><div class="pivot-bar-item-title">Subscriptions</div></ytm-pivot-bar-item-renderer>
    <ytm-pivot-bar-item-renderer data-test="pivot-you"><div class="pivot-bar-item-tab pivot-you"></div><div class="pivot-bar-item-title">You</div></ytm-pivot-bar-item-renderer>
  </ytm-pivot-bar-renderer>`;

/**
 * The built-in navigation bar the website renders when its tab request (`/youtubei/v1/guide`)
 * fails, observed on 2026-12-03 after a network drop: class names are the items' target ids, not
 * `pivot-*`.
 */
export const fallbackPivotBar = `
  <ytm-pivot-bar-renderer>
    <ytm-pivot-bar-item-renderer data-test="fallback-home"><div role="tab" class="pivot-bar-item-tab w2w pivot-bar-fallback-item"></div><div class="pivot-bar-item-title w2w">Home</div></ytm-pivot-bar-item-renderer>
    <ytm-pivot-bar-item-renderer data-test="fallback-shorts"><div role="tab" class="pivot-bar-item-tab shorts pivot-bar-fallback-item"></div><div class="pivot-bar-item-title shorts">Shorts</div></ytm-pivot-bar-item-renderer>
    <ytm-pivot-bar-item-renderer data-test="fallback-library"><div role="tab" class="pivot-bar-item-tab library pivot-bar-fallback-item"></div><div class="pivot-bar-item-title library">Library</div></ytm-pivot-bar-item-renderer>
  </ytm-pivot-bar-renderer>`;

export const homeShortsShelf = (header = 'Shorts') => `
  <ytm-rich-section-renderer class="rich-section-single-column" data-test="home-shelf">
    <div class="rich-section-content">
      <grid-shelf-view-model class="ytGridShelfViewModelHost">
        <yt-section-header-view-model><yt-shelf-header-layout><h2>${header}</h2></yt-shelf-header-layout></yt-section-header-view-model>
        <div class="ytGridShelfViewModelGridShelfRow">
          <div class="ytGridShelfViewModelGridShelfItem">${lockup('aaaaaaaaaa1')}</div>
          <div class="ytGridShelfViewModelGridShelfItem">${lockup('aaaaaaaaaa2')}</div>
        </div>
      </grid-shelf-view-model>
    </div>
  </ytm-rich-section-renderer>`;

export const homePage = `
  <ytm-app>
    <ytm-browse>
      <ytm-single-column-browse-results-renderer>
        <ytm-tab-renderer>
          <ytm-rich-grid-renderer>
            ${ordinaryHomeItem('vvvvvvvvvv1')}
            ${homeShortsShelf()}
            ${ordinaryHomeItem('vvvvvvvvvv2', 'My short trip: a 45 second #short film about shorts')}
          </ytm-rich-grid-renderer>
        </ytm-tab-renderer>
      </ytm-single-column-browse-results-renderer>
    </ytm-browse>
    ${pivotBar}
  </ytm-app>`;

/** The home page with the fallback navigation bar instead of the usual one. */
export const homePageWithFallbackBar = homePage.replace(pivotBar, fallbackPivotBar);

export const searchResultCard = (id: string, href: string) => `
  <ytm-video-with-context-renderer data-test="card-${id}">
    <ytm-media-item>
      <a href="${href}"><ytm-thumbnail-cover></ytm-thumbnail-cover></a>
      <ytw-channel-thumbnail-with-link-renderer><a href="/@cook${id}"></a></ytw-channel-thumbnail-with-link-renderer>
      <h3>Card ${id}</h3>
    </ytm-media-item>
  </ytm-video-with-context-renderer>`;

export const searchPage = `
  <ytm-app>
    <ytm-search>
      <ytm-section-list-renderer>
        <lazy-list>
          <ytm-item-section-renderer class="fullbleed" data-test="search-section">
            <lazy-list>
              ${searchResultCard('sssssssss01', '/watch?v=sssssssss01')}
              <grid-shelf-view-model class="ytGridShelfViewModelHost item" data-test="search-shelf">
                ${lockup('bbbbbbbbbb1')}${lockup('bbbbbbbbbb2')}
              </grid-shelf-view-model>
              ${searchResultCard('sssssssss02', '/shorts/sssssssss02')}
              ${searchResultCard('sssssssss03', 'https://m.youtube.com/watch?v=sssssssss03&feature=shorts')}
            </lazy-list>
          </ytm-item-section-renderer>
        </lazy-list>
      </ytm-section-list-renderer>
    </ytm-search>
    ${pivotBar}
  </ytm-app>`;

export const watchPage = `
  <ytm-app>
    <ytm-watch>
      <ytm-single-column-watch-next-results-renderer>
        <ytm-item-section-renderer>
          <lazy-list>
            ${searchResultCard('wwwwwwwww01', '/watch?v=wwwwwwwww01')}
            <ytm-reel-shelf-renderer class="item" data-test="reel-shelf">
              <div class="reel-shelf-header"><h3 class="reel-shelf-title-wrapper"><span class="reel-shelf-title">Shorts</span></h3></div>
              <div class="reel-shelf-items">${lockup('cccccccccc1')}${lockup('cccccccccc2')}</div>
            </ytm-reel-shelf-renderer>
            ${searchResultCard('wwwwwwwww02', '/watch?v=wwwwwwwww02')}
          </lazy-list>
        </ytm-item-section-renderer>
      </ytm-single-column-watch-next-results-renderer>
    </ytm-watch>
  </ytm-app>`;

const tab = (title: string) =>
  `<yt-tab-shape role="tab" class="ytTabShapeHost" tab-title="${title}"><div>${title}</div></yt-tab-shape>`;

/** Channel tabs in any language; the page data maps titles to tab URLs. */
export const channelPage = (titles: readonly string[]) => `
  <ytm-app>
    <ytm-browse>
      <ytm-single-column-browse-results-renderer class="modern-tabs">
        <div class="single-column-browse-results-tab-bar"><div class="single-column-browse-results-tabs">
          <yt-tab-group-shape><div class="tabGroupShapeTabs">${titles.map(tab).join('')}</div></yt-tab-group-shape>
        </div></div>
        <ytm-tab-renderer>
          <ytm-compact-video-renderer data-test="channel-video"><a href="/watch?v=ccccccccc01">Video</a></ytm-compact-video-renderer>
        </ytm-tab-renderer>
      </ytm-single-column-browse-results-renderer>
    </ytm-browse>
  </ytm-app>`;

export const channelTabData = (titles: readonly string[], paths: readonly string[]) => ({
  contents: {
    singleColumnBrowseResultsRenderer: {
      tabs: titles.map((title, i) => ({
        tabRenderer: {
          title,
          endpoint: { commandMetadata: { webCommandMetadata: { url: `/@x/${paths[i]}` } } },
        },
      })),
    },
  },
});

export const channelShortsGalleryItem = (id: string) => `
  <ytm-rich-item-renderer class="is-shorts" data-test="gallery-${id}">${lockup(id)}</ytm-rich-item-renderer>`;

const historyCard = (id: string, href: string) => `
  <ytm-video-card-renderer class="horizontal-card-list-card" data-test="you-card-${id}">
    <a class="video-card-image" href="${href}"><ytm-compact-thumbnail></ytm-compact-thumbnail></a>
    <div class="video-card-metadata">
      <a class="video-card-title-container" href="${href}"><h4 class="video-card-title">Video ${id}</h4></a>
      <ytm-bottom-sheet-renderer class="video-card-menu"><button aria-label="Action menu"></button></ytm-bottom-sheet-renderer>
    </div>
  </ytm-video-card-renderer>`;

/** Signed-in You page: the history row mixes ordinary and Shorts cards (observed 2026-12-02). */
export const youPage = `
  <ytm-app>
    <ytm-browse>
      <lazy-list>
        <ytm-item-section-renderer data-test="you-history-section">
          <lazy-list>
            <ytm-horizontal-card-list-renderer data-test="you-history-row">
              ${historyCard('yyyyyyyyy01', '/watch?v=yyyyyyyyy01')}
              ${historyCard('yyyyyyyyy02', '/shorts/yyyyyyyyy02')}
              ${historyCard('yyyyyyyyy03', '/watch?v=yyyyyyyyy03')}
            </ytm-horizontal-card-list-renderer>
          </lazy-list>
        </ytm-item-section-renderer>
      </lazy-list>
    </ytm-browse>
  </ytm-app>`;
