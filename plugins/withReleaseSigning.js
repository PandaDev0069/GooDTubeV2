// CommonJS because Expo's config loader transpiles app.config.ts but not the files it imports.
// Types: withReleaseSigning.d.ts.
const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Release signing with the owner's private upload key (ADR-056).
 *
 * The keystore and its passwords stay outside the repository. Gradle reads them from these
 * properties, normally set in `%USERPROFILE%\.gradle\gradle.properties`:
 * GOODTUBE_UPLOAD_STORE_FILE, GOODTUBE_UPLOAD_STORE_PASSWORD, GOODTUBE_UPLOAD_KEY_ALIAS and
 * GOODTUBE_UPLOAD_KEY_PASSWORD. A release build without them fails; it never falls back to the
 * template's public debug key. Debug builds are unchanged.
 */

const RELEASE_SIGNING_MARKER = '// @goodtube/release-signing';

const RELEASE_SIGNING_PROPERTIES = Object.freeze([
  'GOODTUBE_UPLOAD_STORE_FILE',
  'GOODTUBE_UPLOAD_STORE_PASSWORD',
  'GOODTUBE_UPLOAD_KEY_ALIAS',
  'GOODTUBE_UPLOAD_KEY_PASSWORD',
]);

const SIGNING_CONFIG = `        release {
            ${RELEASE_SIGNING_MARKER}
            // Owner-controlled upload key, read from Gradle properties outside the repository.
            if (findProperty('GOODTUBE_UPLOAD_STORE_FILE')) {
                storeFile file(findProperty('GOODTUBE_UPLOAD_STORE_FILE'))
                storePassword findProperty('GOODTUBE_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('GOODTUBE_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('GOODTUBE_UPLOAD_KEY_PASSWORD')
            }
        }
`;

// Release packaging tasks of the Android Gradle Plugin. Without a store file the plugin treats the
// release variant as unsigned and creates no validateSigningRelease task, so the guard checks the
// task graph instead: any scheduled release packaging task requires the owner's key.
const RELEASE_PACKAGING_TASKS = Object.freeze([
  'packageRelease',
  'packageReleaseBundle',
  'packageReleaseUniversalApk',
]);

const RELEASE_GUARD = `
${RELEASE_SIGNING_MARKER}
// Refuse to build a release without the owner's key: never an unsigned or debug-signed release.
gradle.taskGraph.whenReady { graph ->
    def releasePackaging = [${RELEASE_PACKAGING_TASKS.map((name) => `'${name}'`).join(', ')}].collect { "\${project.path}:\${it}" }
    if (releasePackaging.any { graph.hasTask(it) }) {
        def missing = [${RELEASE_SIGNING_PROPERTIES.map((name) => `'${name}'`).join(', ')}].findAll { !project.findProperty(it) }
        if (!missing.isEmpty()) {
            throw new GradleException("GooDTube release signing: set " + missing.join(', ') + " in your user gradle.properties (see README).")
        }
    }
}
`;

const DEBUG_SIGNING_CONFIG = /( {4}signingConfigs \{\n {8}debug \{\n[\s\S]*?\n {8}\}\n)/;
const RELEASE_BUILD_TYPE_SIGNING =
  /( {8}release \{\n(?: {12}\/\/[^\n]*\n)*)( {12})signingConfig signingConfigs\.debug\n/;

/**
 * Adds the release signing config, points the release build type at it and appends the guard.
 * Idempotent. Throws if the generated build.gradle no longer has the expected template shape, so a
 * template change cannot silently keep the debug key.
 *
 * @param {string} buildGradle
 * @returns {string}
 */
function applyReleaseSigning(buildGradle) {
  if (buildGradle.includes(RELEASE_SIGNING_MARKER)) {
    return buildGradle;
  }
  if (!DEBUG_SIGNING_CONFIG.test(buildGradle)) {
    throw new Error('withReleaseSigning: debug signingConfig block not found in app/build.gradle');
  }
  if (!RELEASE_BUILD_TYPE_SIGNING.test(buildGradle)) {
    throw new Error(
      'withReleaseSigning: release build type with "signingConfig signingConfigs.debug" not found in app/build.gradle',
    );
  }
  const withConfig = buildGradle.replace(DEBUG_SIGNING_CONFIG, `$1${SIGNING_CONFIG}`);
  const withBuildType = withConfig.replace(
    RELEASE_BUILD_TYPE_SIGNING,
    '$1$2signingConfig signingConfigs.release\n',
  );
  return `${withBuildType.replace(/\n*$/, '\n')}${RELEASE_GUARD}`;
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (gradleConfig) => {
    if (gradleConfig.modResults.language !== 'groovy') {
      throw new Error('withReleaseSigning: app/build.gradle must be Groovy');
    }
    gradleConfig.modResults.contents = applyReleaseSigning(gradleConfig.modResults.contents);
    return gradleConfig;
  });

module.exports = withReleaseSigning;
module.exports.default = withReleaseSigning;
module.exports.applyReleaseSigning = applyReleaseSigning;
module.exports.RELEASE_SIGNING_MARKER = RELEASE_SIGNING_MARKER;
module.exports.RELEASE_SIGNING_PROPERTIES = RELEASE_SIGNING_PROPERTIES;
module.exports.RELEASE_PACKAGING_TASKS = RELEASE_PACKAGING_TASKS;
