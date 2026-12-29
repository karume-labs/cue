import {
  type GithubRelease,
  mapGithubRelease,
  type SiteRelease,
} from "@/data/github-releases-helpers";
import { RELEASES } from "@/data/releases";
import { getGithubToken } from "@/env";
import { REPO_URL } from "@/lib/constants";

export type { ReleaseAsset } from "@/data/github-releases-helpers";
export type { SiteRelease };

const RELEASES_API =
  "https://api.github.com/repos/karume-labs/cue/releases?per_page=100";

const fromStatic = (): SiteRelease[] =>
  RELEASES.map((release, index) => ({
    version: release.version,
    tag: `v${release.version}`,
    title: release.title,
    date: release.date,
    summary: release.summary,
    notes: release.highlights,
    githubUrl: release.githubUrl,
    siteUrl: `/releases/tag/v${release.version}`,
    assets: [],
    latest: index === 0,
  }));

const compareVersions = (a: string, b: string): number => {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

// GitHub is the source for the release list. A static entry that GitHub does
// not list yet (a release page published a moment before its site build) is
// added from src/data/releases.ts, so the new version is never missing.
const mergeStaticReleases = (releases: SiteRelease[]): SiteRelease[] => {
  const seen = new Set(releases.map((release) => release.version));
  const missing = fromStatic().filter((release) => !seen.has(release.version));
  return [...releases, ...missing]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || compareVersions(b.version, a.version),
    )
    .map((release, index) => ({ ...release, latest: index === 0 }));
};

let cached: Promise<SiteRelease[]> | null = null;

/**
 * Releases read from the GitHub Releases API at build time. This site page is
 * the same list as the GitHub releases page, in the same URL shape
 * (/releases/tag/<tag>). When the API is not reachable the static list in
 * src/data/releases.ts is the fallback, so the build never fails.
 */
export const getReleases = (): Promise<SiteRelease[]> => {
  if (cached) return cached;
  cached = (async () => {
    try {
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "cue-site",
      };
      const token = getGithubToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(RELEASES_API, { headers });
      if (!res.ok) throw new Error(`GitHub API ${res.status}`);
      const list = (await res.json()) as GithubRelease[];
      const releases = list
        .filter(
          (raw) => typeof raw.tag_name === "string" && raw.tag_name.length > 0,
        )
        .map(mapGithubRelease);
      return mergeStaticReleases(releases.length > 0 ? releases : fromStatic());
    } catch {
      return fromStatic();
    }
  })();
  return cached;
};

export const formatSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export const REPO_RELEASES_URL = `${REPO_URL}/releases`;
