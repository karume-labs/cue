import {
  AndroidConfig,
  type AndroidManifest,
  type ConfigPlugin,
  type ExportedConfigWithProps,
  withAndroidManifest,
} from "@expo/config-plugins";

// Bringing Cue back from a system permission screen after a grant launches the
// launcher intent from the background. MIUI/HyperOS, ColorOS and stock Android
// only let that reuse the existing task when MainActivity has no task affinity
// and is singleTop; without this the system can ignore the relaunch and leave
// the user in Settings.
const REORDER_TASKS = "android.permission.REORDER_TASKS";

const withMainActivityReturn: ConfigPlugin = (config) =>
  withAndroidManifest(
    config,
    (config: ExportedConfigWithProps<AndroidManifest>) => {
      const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(
        config.modResults,
      );
      mainActivity.$["android:taskAffinity"] = "";
      mainActivity.$["android:launchMode"] = "singleTop";
      // Lets the permission screen raise Cue's own task as a second return
      // path when a background activity start is blocked.
      const usesPermissions =
        config.modResults.manifest["uses-permission"] ?? [];
      if (
        !usesPermissions.some(
          (permission) => permission.$["android:name"] === REORDER_TASKS,
        )
      ) {
        usesPermissions.push({ $: { "android:name": REORDER_TASKS } });
        config.modResults.manifest["uses-permission"] = usesPermissions;
      }
      return config;
    },
  );

export default withMainActivityReturn;
