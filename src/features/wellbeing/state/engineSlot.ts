/**
 * The well-being engine running in this JavaScript runtime (M6.1). Android relaunches the activity
 * for configuration changes the app does not handle itself (app or system language, font size,
 * display size). React Native then mounts a second app root before it removes the first one, and
 * each root creates its own engine. The newer engine retires the older one when it starts, so two
 * engines never count usage at the same time and the older database connection is closed. The
 * older root may be removed before or after the newer one starts; a stopped engine therefore stays
 * in the slot until the next engine retires it.
 */
export interface EngineSlot {
  current: {
    readonly owner: object;
    /** Stops the engine's policy and counting (if still running), saves, then closes its storage. */
    readonly retire: () => void;
  } | null;
}

export function createEngineSlot(): EngineSlot {
  return { current: null };
}
