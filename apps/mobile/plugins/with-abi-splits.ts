import { type ConfigPlugin, withAppBuildGradle } from "@expo/config-plugins";

// One APK per CPU type, plus a universal file that runs on every phone.
//
// Why: the app carries native code (video, torrents, cast) for each CPU type.
// A file for one type is smaller; the universal file is the fallback for a
// phone whose type no single file covers. All of them keep the same
// versionCode, so an update from any file installs over any other.
const SPLITS = `
    // Per-CPU APKs and one universal fallback. Added by plugins/with-abi-splits.ts.
    splits {
        abi {
            enable true
            reset()
            include "armeabi-v7a", "arm64-v8a", "x86_64"
            universalApk true
        }
    }
`;

const withAbiSplits: ConfigPlugin = (config) => {
  return withAppBuildGradle(config, (config) => {
    const gradle = config.modResults.contents;
    if (gradle.includes("universalApk true")) return config;
    // The splits block sits with the other android {} settings, before the
    // signing config that the template always writes.
    const marker = "    signingConfigs {";
    if (!gradle.includes(marker)) return config;
    config.modResults.contents = gradle.replace(marker, `${SPLITS}\n${marker}`);
    return config;
  });
};

export default withAbiSplits;
