import { RELEASES } from "@/data/releases";

export interface ReleaseAsset {
  name: string;
  size: number;
  url: string;
}

export interface SiteRelease {
  version: string;
  tag: string;
  title: string;
  date: string;
  summary: string;
  notes: string[];
  /** The release page on GitHub, with the full notes. */
  githubUrl: string;
  /** The release page on this site, in the GitHub URL shape. */
  siteUrl: string;
  assets: ReleaseAsset[];
  latest: boolean;
}

export interface GithubAsset {
  name: string;
  size: number;
  browser_download_url: string;
}

export interface GithubRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  published_at: string | null;
  html_url: string;
  assets: GithubAsset[];
}

export const versionFromTag = (tag: string) => tag.replace(/^v/, "");

export const notesFromBody = (body: string | null): string[] =>
  (body ?? "")
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[-*•]|\d+\.)\s+/, "")
        .replace(/^#+\s*/, ""),
    )
    .filter((line) => line.length > 0 && !/^https?:\/\/\S+$/.test(line));

export const latestDate = (date: string) => date.slice(0, 10);

export const mapGithubRelease = (
  raw: GithubRelease,
  index: number,
): SiteRelease => {
  const version = versionFromTag(raw.tag_name);
  const tag = raw.tag_name;
  const meta = RELEASES.find((release) => release.version === version);
  const notes = notesFromBody(raw.body);
  return {
    version,
    tag,
    title: meta?.title ?? raw.name ?? `Cue ${version}`,
    date: latestDate(raw.published_at ?? "") || meta?.date || "",
    summary: meta?.summary ?? "",
    notes: notes.length > 0 ? notes : (meta?.highlights ?? []),
    githubUrl: raw.html_url,
    siteUrl: `/releases/tag/${tag}`,
    assets: (raw.assets ?? []).map((asset) => ({
      name: asset.name,
      size: asset.size,
      url: asset.browser_download_url,
    })),
    latest: index === 0,
  };
};
