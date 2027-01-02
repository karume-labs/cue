import { describe, expect, test } from "bun:test";
import {
  isTooFarBehind,
  MAX_UPDATES_BEHIND,
  manifestReleases,
  releaseDateLabel,
  updatesBehind,
} from "@/features/updates/release-history";
import type { UpdateManifest, UpdateRelease } from "@/features/updates/types";

const release = (version: string, versionCode: number): UpdateRelease => ({
  version,
  versionCode,
  apks: {
    universal: {
      url: `https://example.test/${version}.apk`,
      size: 10,
      sha256: `sum-${version}`,
    },
  },
});

const manifest = (
  version: string,
  versionCode: number,
  releases?: UpdateRelease[],
): UpdateManifest => ({
  ...release(version, versionCode),
  releases,
});

describe("manifestReleases", () => {
  test("sorts releases newest first and includes the top-level release", () => {
    const releases = manifestReleases(
      manifest("1.0.15", 23, [
        release("1.0.10", 17),
        release("1.0.14", 21),
        release("1.0.15-old", 23),
      ]),
    );
    expect(releases.map((item) => item.versionCode)).toEqual([23, 21, 17]);
    expect(releases[0].version).toBe("1.0.15");
  });

  test("an old manifest without releases yields its own release", () => {
    const releases = manifestReleases(manifest("1.0.15", 23));
    expect(releases).toHaveLength(1);
    expect(releases[0].versionCode).toBe(23);
  });
});

describe("updatesBehind", () => {
  test("counts published releases newer than the installed build", () => {
    const releases = [23, 21, 20, 19, 18, 17, 10].map((code, index) =>
      release(`1.0.${index}`, code),
    );
    expect(
      updatesBehind(releases, { version: "1.0.12", versionCode: 19 }),
    ).toBe(3);
  });

  test("a build on the latest release is zero behind", () => {
    const releases = [release("1.0.15", 23), release("1.0.14", 21)];
    expect(
      updatesBehind(releases, { version: "1.0.15", versionCode: 23 }),
    ).toBe(0);
  });

  test("an old manifest with only the latest release falls back to the code gap", () => {
    const releases = [release("1.0.15", 23)];
    expect(
      updatesBehind(releases, { version: "1.0.12", versionCode: 18 }),
    ).toBe(5);
  });
});

describe("isTooFarBehind", () => {
  test("10 updates behind is allowed and 11 is forced", () => {
    const tenNewer = Array.from({ length: MAX_UPDATES_BEHIND }, (_, index) =>
      release(`1.0.${index + 11}`, 11 + index),
    ).reverse();
    const current = { version: "1.0.10", versionCode: 10 };
    expect(isTooFarBehind(tenNewer[0], current, tenNewer)).toBe(false);

    const elevenNewer = [release("1.0.21", 21), ...tenNewer].filter(
      (item, index, list) =>
        list.findIndex((r) => r.versionCode === item.versionCode) === index,
    );
    expect(isTooFarBehind(elevenNewer[0], current, elevenNewer)).toBe(true);
  });

  test("a current build is never too far behind", () => {
    const releases = [release("1.0.15", 23), release("1.0.14", 21)];
    expect(
      isTooFarBehind(
        releases[0],
        { version: "1.0.15", versionCode: 23 },
        releases,
      ),
    ).toBe(false);
  });
});

describe("releaseDateLabel", () => {
  test("returns null for a missing or invalid date", () => {
    expect(releaseDateLabel()).toBeNull();
    expect(releaseDateLabel("not a date")).toBeNull();
  });

  test("formats a published date", () => {
    expect(releaseDateLabel("2026-12-31T12:00:00.000Z")).toContain("2026");
  });
});
