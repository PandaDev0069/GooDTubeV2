/**
 * Development diagnostics (docs/02-architecture.md "Security and observability"): event category
 * and small sanitized fields only. Callers must never pass URLs, titles, account data, cookies or
 * tokens. Nothing is logged in release builds and nothing leaves the device.
 */
export type DevLogValue = string | number | boolean;

export function devLog(category: string, fields: Readonly<Record<string, DevLogValue>> = {}): void {
  if (!__DEV__) {
    return;
  }
  const parts = Object.entries(fields).map(([key, value]) => `${key}=${String(value)}`);
  // eslint-disable-next-line no-console -- sole development log sink; sanitized fields only.
  console.info(`[${category}]${parts.length > 0 ? ` ${parts.join(' ')}` : ''}`);
}
