import { type ConfigPlugin, withGradleProperties } from "@expo/config-plugins";

// Release-only size work, kept in a plugin so `expo prebuild --clean` cannot
// drop it.
//
//  - android.enableR8.fullMode: R8 shrinks and optimises harder than its
//    compatibility mode. It removes more dead code from the libraries.
//  - android.r8.optimizedResourceShrinking: resource shrinking uses the result
//    of R8 instead of a guess, so unused drawables, layouts and strings go too.
//  - android.enableResourceOptimizations: AAPT2 optimises resources in release.
//
// The minify and shrink switches themselves come from expo-build-properties in
// app.json (enableMinifyInReleaseBuilds, enableShrinkResourcesInReleaseBuilds).
const PROPS: Array<{ key: string; value: string }> = [
  { key: "android.enableR8.fullMode", value: "true" },
  { key: "android.r8.optimizedResourceShrinking", value: "true" },
  { key: "android.enableResourceOptimizations", value: "true" },
];

const withReleaseOptimizations: ConfigPlugin = (config) => {
  return withGradleProperties(config, (config) => {
    const keys = new Set(PROPS.map((prop) => prop.key));
    const kept = config.modResults.filter(
      (item) => !(item.type === "property" && keys.has(item.key)),
    );
    for (const prop of PROPS) {
      kept.push({ type: "property", key: prop.key, value: prop.value });
    }
    config.modResults = kept;
    return config;
  });
};

export default withReleaseOptimizations;
