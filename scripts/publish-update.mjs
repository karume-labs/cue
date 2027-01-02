#!/usr/bin/env node
// guardrails-ignore-file no-process-env: release CLI reads CI env values (UPDATE_*, MINIMUM_VERSION_CODE) to build the manifest.
// Publishes the Android release files for the site and for the in-app updater.
//
// What it does:
//  1. copies the four APKs the release build writes to apps/www/public/updates/
//  2. writes apps/www/public/updates/android.json (the file the app reads at
//     startup to know a newer build exists)
//  3. prints the `gh release` command that uploads the same files to GitHub
//
// Run it after `bun run build` in apps/mobile. Nothing here pushes or uploads
// by itself.

import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appJson = JSON.parse(
  readFileSync(join(root, "apps/mobile/app.json"), "utf8"),
).expo;
// The version comes from app.json by default. UPDATE_VERSION and
// UPDATE_VERSION_CODE let a run publish an already built pair of APKs whose
// native version is older than app.json (a bump that was not prebuilt yet).
const version = process.env.UPDATE_VERSION ?? appJson.version;
const versionCode = Number(
  process.env.UPDATE_VERSION_CODE ?? appJson.android?.versionCode ?? 1,
);
const apkDir = join(root, "apps/mobile/android/app/build/outputs/apk/release");
const outDir = join(root, "apps/www/public/updates");
// The site does not carry the APKs (see .gitignore), so the default download
// place is the GitHub Release for this version. UPDATE_BASE_URL points a run at
// another host, such as the local test server in docs/UPDATES.md.
const baseUrl =
  process.env.UPDATE_BASE_URL ??
  `https://github.com/karume-labs/cue/releases/download/v${version}`;

// The four files the ABI splits produce, and the name each one gets on the site.
const FILES = [
  { key: "arm64-v8a", from: "app-arm64-v8a-release.apk" },
  { key: "armeabi-v7a", from: "app-armeabi-v7a-release.apk" },
  { key: "x86_64", from: "app-x86_64-release.apk" },
  { key: "universal", from: "app-universal-release.apk" },
];

const sha256 = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

mkdirSync(outDir, { recursive: true });

const apks = {};
for (const { key, from } of FILES) {
  const source = join(apkDir, from);
  if (!existsSync(source)) {
    console.error(`missing ${from} in ${apkDir}`);
    process.exit(1);
  }
  const target = join(outDir, from);
  copyFileSync(source, target);
  const { size } = statSync(target);
  apks[key] = { url: `${baseUrl}/${from}`, size, sha256: sha256(target) };
  console.log(`${from.padEnd(34)} ${(size / 1024 / 1024).toFixed(1)} MB`);
}

const releasedAt = new Date().toISOString();
const notes = (process.env.UPDATE_NOTES ?? "").split("|").filter(Boolean);
const release = { version, versionCode, releasedAt, notes, apks };
const manifestPath = join(outDir, "android.json");

// Carry the release history forward so the app can list older builds too.
const previousReleases = () => {
  if (!existsSync(manifestPath)) return [];
  try {
    const previous = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (Array.isArray(previous.releases)) return previous.releases;
    if (previous.version && previous.apks) {
      const {
        version: v,
        versionCode: c,
        releasedAt: r,
        notes: n,
        apks: a,
      } = previous;
      return [{ version: v, versionCode: c, releasedAt: r, notes: n, apks: a }];
    }
    return [];
  } catch {
    return [];
  }
};

const releases = [release, ...previousReleases()]
  .filter((item) => item && item.versionCode !== versionCode)
  .sort((a, b) => b.versionCode - a.versionCode);

const manifest = {
  app: "cue",
  ...release,
  minimumVersionCode: Number(process.env.MINIMUM_VERSION_CODE ?? 1),
  releases,
};

writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `\nwrote ${join("apps/www/public/updates", "android.json")} for ${version} (${versionCode})`,
);

const assets = FILES.map(({ from }) =>
  join("apps/www/public/updates", from),
).join(" ");
console.log(
  `\nUpload the same files to the release when you are ready:\n  gh release create v${version} ${assets} --title "Cue ${version}" --notes "..."`,
);
