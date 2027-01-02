import type {
  AppVersion,
  UpdateManifest,
  UpdateRelease,
} from "@/features/updates/types";

/** A build more than this many releases behind must install the latest one. */
export const MAX_UPDATES_BEHIND = 10;

export const releaseFromManifest = (
  manifest: UpdateManifest,
): UpdateRelease => ({
  version: manifest.version,
  versionCode: manifest.versionCode,
  releasedAt: manifest.releasedAt,
  notes: manifest.notes,
  apks: manifest.apks,
});

const isRelease = (value: unknown): value is UpdateRelease => {
  if (!value || typeof value !== "object") return false;
  const release = value as Partial<UpdateRelease>;
  return (
    typeof release.version === "string" &&
    typeof release.versionCode === "number" &&
    !!release.apks &&
    typeof release.apks === "object"
  );
};

/**
 * All published releases, newest first. The top-level manifest is always
 * included, and an old manifest without a `releases` list still yields the
 * latest release alone.
 */
export const manifestReleases = (manifest: UpdateManifest): UpdateRelease[] => {
  const byCode = new Map<number, UpdateRelease>();
  if (Array.isArray(manifest.releases)) {
    for (const release of manifest.releases) {
      if (isRelease(release)) byCode.set(release.versionCode, release);
    }
  }
  const own = releaseFromManifest(manifest);
  byCode.set(own.versionCode, own);
  return [...byCode.values()].sort((a, b) => b.versionCode - a.versionCode);
};

/** How many published updates sit between the installed build and latest. */
export const updatesBehind = (
  releases: UpdateRelease[],
  current: AppVersion,
): number => {
  if (releases.length <= 1) {
    const latest = releases[0];
    return latest ? Math.max(0, latest.versionCode - current.versionCode) : 0;
  }
  return releases.filter((release) => release.versionCode > current.versionCode)
    .length;
};

/** True when the installed build is more than 10 updates behind. */
export const isTooFarBehind = (
  latest: UpdateRelease,
  current: AppVersion,
  releases: UpdateRelease[],
): boolean =>
  latest.versionCode > current.versionCode &&
  updatesBehind(releases, current) > MAX_UPDATES_BEHIND;

/** "Dec 31, 2026" for a release row, or null when the date is absent. */
export const releaseDateLabel = (releasedAt?: string): string | null => {
  if (!releasedAt) return null;
  const date = new Date(releasedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};
