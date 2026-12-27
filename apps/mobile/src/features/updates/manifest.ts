import Constants from "expo-constants";
import type { ApkFile, ApkKey, AppVersion, UpdateManifest } from "./types";

// Where the published update file lives. The site serves it, and the release
// script writes it (`scripts/publish-update.sh`). A dev build can point it at a
// local server with EXPO_PUBLIC_UPDATE_MANIFEST_URL.
export const UPDATE_MANIFEST_URL =
  process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL ??
  "https://cue.karume.one/updates/android.json";

const FETCH_TIMEOUT_MS = 10_000;
// The launch check runs while the splash is still up. A slow or offline server
// must not hold the app there for the full request timeout; if the file does
// not arrive in this short window, the app opens and the next check tries
// again.
export const STARTUP_FETCH_TIMEOUT_MS = 2_000;

/** The version in the running app, from its own embedded config. */
export const currentVersion = (): AppVersion => {
  const config = Constants.expoConfig;
  const fromConfig = config?.android?.versionCode;
  const fromNative = Number(Constants.nativeBuildVersion);
  const versionCode =
    typeof fromConfig === "number"
      ? fromConfig
      : Number.isFinite(fromNative)
        ? fromNative
        : 0;
  return {
    version: config?.version ?? Constants.nativeAppVersion ?? "0.0.0",
    versionCode,
  };
};

/** Reads the update file. Throws with a short reason on a bad answer. */
export const fetchUpdateManifest = async (
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<UpdateManifest> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // The time in the query stops an old copy answering from a cache.
    const response = await fetch(`${UPDATE_MANIFEST_URL}?t=${Date.now()}`, {
      headers: { "cache-control": "no-cache" },
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(`The update server answered ${response.status}.`);
    const data = (await response.json()) as UpdateManifest;
    if (typeof data?.versionCode !== "number" || !data.apks) {
      throw new Error("The update file is not in the right shape.");
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * The APK that fits this phone. The phone lists its own CPU types in order of
 * preference, so the first match wins. The universal file is the fallback: it
 * runs on every phone, and it is larger.
 */
// expo-device is loaded on first use: an older dev build has no such native
// module, and the app must still start there.
const cpuArchitectures = (): string[] => {
  try {
    const device = require("expo-device") as typeof import("expo-device");
    return (device.supportedCpuArchitectures ?? []) as string[];
  } catch {
    return [];
  }
};

export const apkForDevice = (
  manifest: UpdateManifest,
): { key: ApkKey; apk: ApkFile } | null => {
  const supported = cpuArchitectures();
  for (const abi of supported) {
    const key = abi as ApkKey;
    const apk = manifest.apks[key];
    if (apk) return { key, apk };
  }
  const universal = manifest.apks.universal;
  if (universal) return { key: "universal", apk: universal };
  // No match and no universal file: take whatever the file offers, so a
  // half-published release still reaches people.
  for (const key of Object.keys(manifest.apks) as ApkKey[]) {
    const apk = manifest.apks[key];
    if (apk) return { key, apk };
  }
  return null;
};

/** True when the published build is newer than the one running. */
export const isNewer = (
  manifest: UpdateManifest,
  current: AppVersion,
): boolean => manifest.versionCode > current.versionCode;

/** True when the app must not be used before the update is installed. */
export const isRequired = (
  manifest: UpdateManifest,
  current: AppVersion,
): boolean =>
  typeof manifest.minimumVersionCode === "number" &&
  current.versionCode < manifest.minimumVersionCode;

// A build that is more than this many release builds behind must be updated
// before the app can be used at all.
export const MAX_VERSIONS_BEHIND = 3;

export const versionsBehind = (
  manifest: UpdateManifest,
  current: AppVersion,
): number => Math.max(0, manifest.versionCode - current.versionCode);

/** True when the installed build is more than 3 releases behind. */
export const isTooFarBehind = (
  manifest: UpdateManifest,
  current: AppVersion,
): boolean =>
  manifest.versionCode > current.versionCode &&
  versionsBehind(manifest, current) > MAX_VERSIONS_BEHIND;

/** "38.4 MB" for the dialog, so the size is known before the download. */
export const formatSize = (bytes: number): string => {
  if (bytes <= 0) return "unknown size";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
