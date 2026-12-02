import { MAX_MESSAGE_LENGTH, parseFilterMessage } from '@/features/filtering/bridge/filterMessages';

const health = {
  source: 'goodtube-filter',
  v: 1,
  type: 'health',
  version: '2026.12.02-1',
  ok: true,
  has: true,
  css: true,
  blocked: false,
  items: 3,
  navigation: 1,
  channelTabs: 0,
  unmarked: 0,
  clicks: 0,
  batches: 10,
  nodes: 40,
  maxMs: 1.2,
  totalMs: 4,
};

const send = (value: unknown) => parseFilterMessage(JSON.stringify(value));

describe('parseFilterMessage', () => {
  it('accepts a health report', () => {
    expect(send(health)).toMatchObject({ type: 'health', ok: true, items: 3 });
  });

  it('accepts a failure report with only a version', () => {
    expect(
      send({ source: 'goodtube-filter', v: 1, type: 'health', version: 'x', ok: false }),
    ).toMatchObject({
      type: 'health',
      ok: false,
    });
  });

  it('accepts route and blocked-click hints', () => {
    expect(send({ source: 'goodtube-filter', v: 1, type: 'route', kind: 'player' })).toEqual({
      type: 'route',
      kind: 'player',
    });
    expect(send({ source: 'goodtube-filter', v: 1, type: 'blocked-click' })).toEqual({
      type: 'blocked-click',
    });
  });

  it.each([
    ['not a string', 42],
    ['not JSON', '{'],
    ['wrong source', JSON.stringify({ ...health, source: 'website' })],
    ['wrong protocol version', JSON.stringify({ ...health, v: 2 })],
    ['unknown type', JSON.stringify({ ...health, type: 'eval' })],
    ['array', JSON.stringify([health])],
    ['negative count', JSON.stringify({ ...health, items: -1 })],
    ['string count', JSON.stringify({ ...health, items: '3' })],
    ['infinite count', JSON.stringify({ ...health, maxMs: 1e999 })],
    ['missing flag', JSON.stringify({ ...health, css: undefined })],
    ['long version', JSON.stringify({ ...health, version: 'x'.repeat(33) })],
    [
      'unknown route kind',
      JSON.stringify({ source: 'goodtube-filter', v: 1, type: 'route', kind: 'x' }),
    ],
    ['oversized', JSON.stringify({ ...health, pad: 'x'.repeat(MAX_MESSAGE_LENGTH) })],
  ])('rejects %s', (_name, data) => {
    expect(parseFilterMessage(data)).toBeNull();
  });

  it('drops extra fields (no URL or text passes through)', () => {
    const parsed = send({ ...health, url: 'https://m.youtube.com/watch?v=x', title: 't' });
    expect(parsed).not.toHaveProperty('url');
    expect(parsed).not.toHaveProperty('title');
  });
});
