/**
 * Storage failure categories shown to the user and used for recovery. Messages are fixed text:
 * they never contain stored values, SQL parameters or file paths.
 */
export type StorageErrorCode =
  /** The database could not be opened, or it was closed. */
  | 'unavailable'
  /** The file was written by a newer app version; it is left untouched. */
  | 'schema-too-new'
  /** A schema migration failed and was rolled back. */
  | 'migration-failed'
  /** A stored row does not match the expected shape. */
  | 'invalid-data'
  /** The caller passed a value that fails validation; nothing was written. */
  | 'invalid-input'
  /** The row to change does not exist (for example, deleted on another screen). */
  | 'not-found'
  /** A read or write failed in SQLite. */
  | 'query-failed'
  /** Opening or reading the database did not finish within the time limit. */
  | 'timeout';

export class StorageError extends Error {
  override readonly name = 'StorageError';

  constructor(
    readonly code: StorageErrorCode,
    message: string,
    options?: { readonly cause?: unknown },
  ) {
    super(message, options);
  }
}

/** Wraps unexpected errors (SQLite exceptions) so callers can rely on `StorageError`. */
export function toStorageError(error: unknown, fallback: StorageErrorCode): StorageError {
  if (error instanceof StorageError) {
    return error;
  }
  return new StorageError(fallback, 'A storage operation failed.', { cause: error });
}
