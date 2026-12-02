import type { StorageErrorCode } from '@/storage/storageError';

/** User-facing text for a failed write; nothing was saved in every case. */
export function writeErrorMessage(code: StorageErrorCode): string {
  switch (code) {
    case 'invalid-input':
      return 'That value is not valid. Nothing was saved.';
    case 'not-found':
      return 'This blocked time no longer exists.';
    case 'unavailable':
      return 'Local data is not available. Nothing was saved.';
    default:
      return 'Could not save. Nothing was changed; try again.';
  }
}
