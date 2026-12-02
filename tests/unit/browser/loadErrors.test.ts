import { errorCopy } from '@/features/browser/components/errorCopy';
import {
  classifyLoadError,
  isBlockingHttpStatus,
  type BrowserErrorKind,
} from '@/features/browser/state/loadErrors';

describe('classifyLoadError', () => {
  it.each([
    [-2, 'network'],
    [-6, 'network'],
    [-7, 'network'],
    [-8, 'timeout'],
    [-11, 'secure-connection'],
    [-1, 'unknown'],
    [-16, 'unknown'],
  ] as const)('Android code %p -> %p', (code, kind) => {
    expect(classifyLoadError({ code })).toBe(kind);
    expect(classifyLoadError({ code, domain: '' })).toBe(kind);
  });

  it.each([
    [-999, 'ignore'],
    [-1001, 'timeout'],
    [-1003, 'network'],
    [-1004, 'network'],
    [-1005, 'network'],
    [-1009, 'network'],
    [-1018, 'network'],
    [-1020, 'network'],
    [-1200, 'secure-connection'],
    [-1202, 'secure-connection'],
    [-1206, 'secure-connection'],
    [-2000, 'secure-connection'],
    [-1100, 'unknown'],
  ] as const)('iOS NSURLErrorDomain %p -> %p', (code, kind) => {
    expect(classifyLoadError({ code, domain: 'NSURLErrorDomain' })).toBe(kind);
  });

  it.each([
    [102, 'ignore'],
    [204, 'ignore'],
    [101, 'unknown'],
  ] as const)('iOS WebKitErrorDomain %p -> %p', (code, kind) => {
    expect(classifyLoadError({ code, domain: 'WebKitErrorDomain' })).toBe(kind);
  });

  it('maps unknown domains to unknown', () => {
    expect(classifyLoadError({ code: 1, domain: 'SomethingElse' })).toBe('unknown');
  });
});

describe('isBlockingHttpStatus', () => {
  it.each([
    [200, false],
    [404, false],
    [429, false],
    [499, false],
    [500, true],
    [503, true],
    [599, true],
    [600, false],
  ])('%p -> %p', (status, expected) => {
    expect(isBlockingHttpStatus(status)).toBe(expected);
  });
});

describe('errorCopy', () => {
  const kinds: readonly BrowserErrorKind[] = [
    'network',
    'timeout',
    'secure-connection',
    'http',
    'renderer',
    'unknown',
  ];

  it.each(kinds)('provides non-empty text for %s without any URL', (kind) => {
    const copy = errorCopy({ kind });
    expect(copy.title.length).toBeGreaterThan(0);
    expect(copy.message.length).toBeGreaterThan(0);
    expect(`${copy.title} ${copy.message}`).not.toMatch(/https?:|www\.|\.com/i);
  });

  it('includes the HTTP status when known', () => {
    expect(errorCopy({ kind: 'http', status: 503 }).message).toContain('503');
  });
});
