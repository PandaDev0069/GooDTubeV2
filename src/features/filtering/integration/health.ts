import type { FilterHealthReport } from '../bridge/filterMessages';

/**
 * Filter status shown by the app (docs/02-architecture.md "Shorts filtering"):
 * - inactive: no YouTube content page (for example a sign-in page); the filter does not run there.
 * - initializing: a YouTube page loaded and the page script has not reported yet.
 * - active: the page script reported that its rules are installed. This is not a guarantee that
 *   every Short is removed.
 * - degraded: the script reported a failure, a different rule version, or did not report in time.
 *   The app then fails closed for browsing (see BrowserScreen).
 */
export type FilterStatus = 'inactive' | 'initializing' | 'active' | 'degraded';

export const HEALTH_TIMEOUT_MS = 6_000;

export interface FilterHealthState {
  readonly status: FilterStatus;
  /** True between a finished YouTube page load and the next report. */
  readonly awaitingReport: boolean;
  readonly lastReport: FilterHealthReport | null;
}

export const initialFilterHealth: FilterHealthState = {
  status: 'initializing',
  awaitingReport: false,
  lastReport: null,
};

export type FilterHealthEvent =
  | { readonly type: 'pageLoaded'; readonly filterable: boolean }
  | {
      readonly type: 'report';
      readonly report: FilterHealthReport;
      readonly expectedVersion: string;
    }
  | { readonly type: 'timeout' }
  | { readonly type: 'reset' };

export function filterHealthReducer(
  state: FilterHealthState,
  event: FilterHealthEvent,
): FilterHealthState {
  switch (event.type) {
    case 'pageLoaded':
      if (!event.filterable) {
        return { ...state, status: 'inactive', awaitingReport: false };
      }
      return {
        ...state,
        status: state.status === 'active' ? 'active' : 'initializing',
        awaitingReport: true,
      };
    case 'report': {
      const healthy = event.report.ok && event.report.version === event.expectedVersion;
      return {
        status: healthy ? 'active' : 'degraded',
        awaitingReport: false,
        lastReport: event.report,
      };
    }
    case 'timeout':
      return state.awaitingReport ? { ...state, status: 'degraded', awaitingReport: false } : state;
    case 'reset':
      return initialFilterHealth;
  }
}
