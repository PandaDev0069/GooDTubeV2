import { create } from 'zustand';

interface BrowserSessionState {
  /** Increases whenever website data was cleared; the Watch screen then recreates its WebView. */
  readonly resetCount: number;
  notifySiteDataCleared(): void;
}

/**
 * Connects the Settings screen to the mounted Watch WebView. After website data is cleared the
 * open page still holds its old in-memory state, so the browser starts again from the home page.
 */
export const useBrowserSession = create<BrowserSessionState>()((set) => ({
  resetCount: 0,
  notifySiteDataCleared: () => set((state) => ({ resetCount: state.resetCount + 1 })),
}));
