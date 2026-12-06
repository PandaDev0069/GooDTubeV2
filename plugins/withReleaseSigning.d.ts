import type { ConfigPlugin } from 'expo/config-plugins';

/** Marker comment that makes the transform idempotent. */
export const RELEASE_SIGNING_MARKER: string;

/** Gradle properties that hold the owner's upload key settings (outside the repository). */
export const RELEASE_SIGNING_PROPERTIES: readonly [
  'GOODTUBE_UPLOAD_STORE_FILE',
  'GOODTUBE_UPLOAD_STORE_PASSWORD',
  'GOODTUBE_UPLOAD_KEY_ALIAS',
  'GOODTUBE_UPLOAD_KEY_PASSWORD',
];

/** Release packaging tasks whose presence in the task graph requires the upload key. */
export const RELEASE_PACKAGING_TASKS: readonly [
  'packageRelease',
  'packageReleaseBundle',
  'packageReleaseUniversalApk',
];

/** Pure transform of android/app/build.gradle; throws if the template shape is not recognised. */
export function applyReleaseSigning(buildGradle: string): string;

declare const withReleaseSigning: ConfigPlugin;
export default withReleaseSigning;
