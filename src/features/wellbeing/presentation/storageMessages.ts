import type { StorageErrorCode } from '@/storage/storageError';

/** Why local data cannot be used, for the blocked screen and the Usage and Settings screens. */
export const STORAGE_ERROR_MESSAGES: Readonly<Record<StorageErrorCode, string>> = {
  unavailable: 'Local data could not be opened.',
  'schema-too-new': 'Local data was saved by a newer version of GooDTube.',
  'migration-failed': 'Local data could not be upgraded to this version.',
  'invalid-data': 'Local data is damaged.',
  'invalid-input': 'Local data could not be read.',
  'not-found': 'Local data could not be read.',
  'query-failed': 'Local data could not be read.',
  timeout:
    'Local data did not respond in time. If Try again does not help, close GooDTube completely and open it again.',
};
