/**
 * Messages from the page script. The website's own scripts can call the same bridge, so every
 * message is untrusted: it is size-limited, parsed against an exact shape, and can only trigger a
 * re-check or update a displayed status. It never grants access or carries URLs or titles.
 */

export const MAX_MESSAGE_LENGTH = 2048;

export interface FilterHealthReport {
  readonly type: 'health';
  readonly version: string;
  readonly ok: boolean;
  /** CSS `:has()` support (document-start hiding). */
  readonly has: boolean;
  /** The injected stylesheet is applied (false if a page policy refused it). */
  readonly css: boolean;
  readonly blocked: boolean;
  readonly items: number;
  readonly navigation: number;
  readonly channelTabs: number;
  readonly unmarked: number;
  readonly clicks: number;
  readonly batches: number;
  readonly nodes: number;
  readonly maxMs: number;
  readonly totalMs: number;
}

export type FilterMessage =
  | FilterHealthReport
  | { readonly type: 'route'; readonly kind: 'player' | 'channel-tab' }
  | { readonly type: 'blocked-click' };

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e9
    ? value
    : null;
}

function parseHealth(m: Json): FilterHealthReport | null {
  if (typeof m.version !== 'string' || m.version.length > 32 || typeof m.ok !== 'boolean') {
    return null;
  }
  if (m.ok === false) {
    // Failure reports carry only the version.
    return {
      type: 'health',
      version: m.version,
      ok: false,
      has: false,
      css: false,
      blocked: false,
      items: 0,
      navigation: 0,
      channelTabs: 0,
      unmarked: 0,
      clicks: 0,
      batches: 0,
      nodes: 0,
      maxMs: 0,
      totalMs: 0,
    };
  }
  const numbers = [
    'items',
    'navigation',
    'channelTabs',
    'unmarked',
    'clicks',
    'batches',
    'nodes',
    'maxMs',
    'totalMs',
  ] as const;
  const parsed: Record<(typeof numbers)[number], number> = {
    items: 0,
    navigation: 0,
    channelTabs: 0,
    unmarked: 0,
    clicks: 0,
    batches: 0,
    nodes: 0,
    maxMs: 0,
    totalMs: 0,
  };
  for (const key of numbers) {
    const value = count(m[key]);
    if (value === null) {
      return null;
    }
    parsed[key] = value;
  }
  if (typeof m.has !== 'boolean' || typeof m.css !== 'boolean' || typeof m.blocked !== 'boolean') {
    return null;
  }
  return {
    type: 'health',
    version: m.version,
    ok: true,
    has: m.has,
    css: m.css,
    blocked: m.blocked,
    ...parsed,
  };
}

/** Returns the message, or null for anything that is not exactly a filter message. */
export function parseFilterMessage(data: unknown): FilterMessage | null {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE_LENGTH) {
    return null;
  }
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  if (!isRecord(message) || message.source !== 'goodtube-filter' || message.v !== 1) {
    return null;
  }
  switch (message.type) {
    case 'health':
      return parseHealth(message);
    case 'route':
      return message.kind === 'player' || message.kind === 'channel-tab'
        ? { type: 'route', kind: message.kind }
        : null;
    case 'blocked-click':
      return { type: 'blocked-click' };
    default:
      return null;
  }
}
