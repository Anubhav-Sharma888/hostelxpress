const {
  createRunOncePlugin,
  withAppBuildGradle,
  withGradleProperties,
} = require('expo/config-plugins');

// Sideload APK size optimizations (arm64-v8a target: ~35 MB -> ~16.5 MB).
// Controlled by EXPO_SIDELOAD_COMPRESS=1 so staging sideload APKs stay compact
// while Play Store AAB builds (EXPO_SIDELOAD_COMPRESS=0 or unset) remain clean
// and reversible across repeated `expo prebuild --no-install` runs.
//
// Savings breakdown (v2.1.0 arm64-v8a baseline = 35.0 MB):
//   - expo.useLegacyPackaging=true              deflates .so libs (~24.3 MB -> ~7.9 MB)
//   - expo.gif.enabled=false                    drops unused libgifimage.so (-319 KB)
//   - expo.webp.enabled=false                   drops unused libstatic-webp.so (-502 KB; Android 10+ decodes static WebP natively)
//   - android.enableBundleCompression=true      deflates Hermes bundle (~3.58 MB -> ~1.55 MB)
//   - android.enableShrinkResourcesInReleaseBuilds=true (only when R8 minify is enabled)

const BUNDLE_COMPRESSION_EXPR =
  "enableBundleCompression = (findProperty('android.enableBundleCompression') ?: false).toBoolean()";

function setGradleProperty(properties, key, value) {
  const stringValue = String(value);
  let replaced = false;
  const next = [];
  for (const item of properties) {
    if (item && item.type === 'property' && item.key === key) {
      if (!replaced) {
        next.push({type: 'property', key, value: stringValue});
        replaced = true;
      }
      continue;
    }
    next.push(item);
  }
  if (!replaced) {
    next.push({type: 'property', key, value: stringValue});
  }
  return next;
}

function getGradleProperty(properties, key) {
  const entry = properties.find(item => item && item.type === 'property' && item.key === key);
  return entry ? String(entry.value) : undefined;
}

function applyGradleProperties(properties, enabled) {
  let next = [...properties];
  if (enabled) {
    next = setGradleProperty(next, 'expo.useLegacyPackaging', 'true');
    next = setGradleProperty(next, 'expo.gif.enabled', 'false');
    next = setGradleProperty(next, 'expo.webp.enabled', 'false');
    next = setGradleProperty(next, 'android.enableBundleCompression', 'true');
    // AGP fails release builds if shrinkResources is enabled without R8 minifyEnabled.
    const minifyEnabled = getGradleProperty(next, 'android.enableMinifyInReleaseBuilds') === 'true';
    next = setGradleProperty(
      next,
      'android.enableShrinkResourcesInReleaseBuilds',
      minifyEnabled ? 'true' : 'false',
    );
  } else {
    // Reset sideload-only flags so a prior sideload prebuild never leaks into Play Store AABs.
    next = setGradleProperty(next, 'expo.useLegacyPackaging', 'false');
    next = setGradleProperty(next, 'expo.gif.enabled', 'true');
    next = setGradleProperty(next, 'expo.webp.enabled', 'true');
    next = setGradleProperty(next, 'android.enableBundleCompression', 'false');
    next = setGradleProperty(next, 'android.enableShrinkResourcesInReleaseBuilds', 'false');
  }
  return next;
}

function applyBundleCompression(contents) {
  const activeLine = /^([ \t]*)enableBundleCompression\s*=\s*.+$/m;
  if (activeLine.test(contents)) {
    return contents.replace(activeLine, (_, indent) => `${indent}${BUNDLE_COMPRESSION_EXPR}`);
  }
  // Insert inside the top-level react { ... } block when not already present.
  return contents.replace(/^react\s*\{/m, match => `${match}\n    ${BUNDLE_COMPRESSION_EXPR}`);
}

function withSideloadOptimization(config) {
  const enabled = process.env.EXPO_SIDELOAD_COMPRESS === '1';

  config = withGradleProperties(config, mod => {
    mod.modResults = applyGradleProperties(mod.modResults, enabled);
    return mod;
  });

  config = withAppBuildGradle(config, mod => {
    if (mod.modResults.language === 'groovy') {
      mod.modResults.contents = applyBundleCompression(mod.modResults.contents);
    }
    return mod;
  });

  return config;
}

const plugin = createRunOncePlugin(
  withSideloadOptimization,
  'with-sideload-optimization',
  '1.0.0',
);
plugin.applyGradleProperties = applyGradleProperties;
plugin.applyBundleCompression = applyBundleCompression;

module.exports = plugin;
