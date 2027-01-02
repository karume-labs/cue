// The update file the app reads at startup. It is a plain JSON file served
// next to the website; the APKs it points at are the files the release build
// writes, one per CPU type plus one universal file.
export type ApkKey = "arm64-v8a" | "armeabi-v7a" | "x86_64" | "universal";

export const APK_KEYS: ApkKey[] = [
  "arm64-v8a",
  "armeabi-v7a",
  "x86_64",
  "universal",
];

export interface ApkFile {
  url: string;
  /** Bytes, so the app can show the size before a download on mobile data. */
  size: number;
  sha256: string;
}

export interface UpdateRelease {
  version: string;
  versionCode: number;
  releasedAt?: string;
  notes?: string[];
  apks: Partial<Record<ApkKey, ApkFile>>;
}

export interface UpdateManifest extends UpdateRelease {
  /** Below this code the app must install the update before it is used again. */
  minimumVersionCode?: number;
  /** Published releases, newest first, so the user can pick an earlier build. */
  releases?: UpdateRelease[];
}

export interface AppVersion {
  version: string;
  versionCode: number;
}
