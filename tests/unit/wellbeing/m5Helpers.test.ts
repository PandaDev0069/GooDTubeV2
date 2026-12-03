import { resumePoint } from '@/features/browser/hooks/useBrowserController';
import {
  describeDecision,
  formatCountdown,
  formatRemaining,
} from '@/features/wellbeing/presentation/format';
import { toAppLifecycle } from '@/platform/appLifecycle';

import { zoneCalendar } from '../../support/zoneCalendar';

describe('formatCountdown', () => {
  it.each([
    [0, '0 s'],
    [1, '1 s'],
    [45_000, '45 s'],
    [60_000, '1 min'],
    [725_000, '12 min 5 s'],
    [3_600_000, '1 h'],
    [3_600_001, '1 h 1 min'],
    [4_980_000, '1 h 23 min'],
    [7_199_000, '2 h'],
    [-5, '0 s'],
  ])('%d ms → %s', (ms, text) => {
    expect(formatCountdown(ms)).toBe(text);
  });
});

describe('formatRemaining', () => {
  it('never shows 0 min while time is left', () => {
    expect(formatRemaining(1)).toBe('less than 1 min');
    expect(formatRemaining(59_999)).toBe('less than 1 min');
    expect(formatRemaining(60_000)).toBe('1 min');
    expect(formatRemaining(119_999)).toBe('1 min');
    expect(formatRemaining(0)).toBe('0 min');
    expect(formatRemaining(90 * 60_000)).toBe('1 h 30 min');
  });
});

describe('toAppLifecycle', () => {
  it.each([
    ['active', 'active'],
    ['background', 'background'],
    ['inactive', 'inactive'],
    ['unknown', 'inactive'],
    ['extension', 'inactive'],
    [null, 'inactive'],
    [undefined, 'inactive'],
  ])('%s → %s', (status, lifecycle) => {
    expect(toAppLifecycle(status)).toBe(lifecycle);
  });
});

describe('resumePoint', () => {
  const watch = 'https://m.youtube.com/watch?v=abcdefghijk';
  it('keeps approved YouTube content pages', () => {
    expect(resumePoint(watch, null)).toBe(watch);
    expect(resumePoint('https://m.youtube.com/', watch)).toBe('https://m.youtube.com/');
  });
  it('never resumes a Shorts route, a sign-in page or a foreign page', () => {
    for (const url of [
      'https://m.youtube.com/shorts/abcdefghijk',
      'https://m.youtube.com/@someone/shorts',
      'https://accounts.google.com/signin',
      'https://example.com/',
      'http://m.youtube.com/watch?v=abcdefghijk',
    ]) {
      expect(resumePoint(url, watch)).toBe(watch);
    }
  });
});

describe('describeDecision (M5 wording)', () => {
  const calendar = zoneCalendar('Asia/Tokyo');
  const now = Date.parse('2026-12-07T12:00:00+09:00');
  it('describes enforced states', () => {
    expect(
      describeDecision({ allowed: true, remainingMs: null, nextScheduleStart: null }, now, calendar)
        .title,
    ).toBe('Watch is available');
    expect(
      describeDecision(
        { allowed: false, reasons: ['storage'], nextAllowedAt: null },
        now,
        calendar,
      ),
    ).toEqual({
      title: 'Watch is blocked',
      detail: 'Local data could not be read or saved. No end time is known.',
    });
  });
});
