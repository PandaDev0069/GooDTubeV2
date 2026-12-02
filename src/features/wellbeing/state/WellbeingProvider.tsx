import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';

import type { TimeZoneCalendar } from '../domain/calendar';
import {
  createWellbeingStore,
  type WellbeingDeps,
  type WellbeingState,
  type WellbeingStore,
} from './wellbeingStore';

interface WellbeingContextValue {
  readonly store: WellbeingStore;
  readonly deps: WellbeingDeps;
}

const WellbeingContext = createContext<WellbeingContextValue | null>(null);

/**
 * Opens local storage once for the whole app. Storage failures do not affect the Watch screen in
 * M4 (no enforcement yet); the Usage and Settings screens show them with recovery options.
 */
export function WellbeingProvider({
  deps,
  children,
}: {
  readonly deps: WellbeingDeps;
  readonly children: ReactNode;
}) {
  const [value] = useState<WellbeingContextValue>(() => ({
    store: createWellbeingStore(deps),
    deps,
  }));
  useEffect(() => {
    void value.store.getState().load();
  }, [value]);
  return <WellbeingContext.Provider value={value}>{children}</WellbeingContext.Provider>;
}

function useWellbeingContext(): WellbeingContextValue {
  const value = useContext(WellbeingContext);
  if (value === null) {
    throw new Error('WellbeingProvider is missing.');
  }
  return value;
}

/** Selects from the well-being store. Selectors must return stored values, not new objects. */
export function useWellbeing<T>(selector: (state: WellbeingState) => T): T {
  return useStore(useWellbeingContext().store, selector);
}

/** Current time, refreshed every `intervalMs` while `active`; and the current calendar. */
export function useNow(
  active: boolean,
  intervalMs = 30_000,
): {
  readonly now: number;
  readonly calendar: TimeZoneCalendar;
} {
  const { deps } = useWellbeingContext();
  const [now, setNow] = useState(() => deps.clock.now());
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const tick = () => setNow(deps.clock.now());
    // Refresh at once when the screen becomes active, then periodically.
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [active, deps, intervalMs]);
  return { now, calendar: deps.calendar() };
}
