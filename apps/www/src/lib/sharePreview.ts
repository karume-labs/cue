import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { LOCALE, OG_IMAGE_ALT, TWITTER_HANDLE } from "@/lib/seo";
import { type ClipTokenPayload, decodeClipToken } from "@/lib/shareClipToken";
import { metaDescription, metaTitle, type ShareMeta } from "@/lib/shareMeta";
import type { MediaType } from "@/lib/tmdbMeta";

export interface ClipPageInfo {
  title: string;
  note?: string;
  start?: number;
  end?: number;
}

export interface MediaShareRoute {
  valid: boolean;
  tmdbId?: number;
  season?: number;
  episode?: number;
  imagePath?: string;
  canonicalPath?: string;
  deepLink: string;
  fallbackTitle?: string;
}

export interface ClipShareRoute {
  valid: boolean;
  payload: ClipTokenPayload | null;
  clip: ClipPageInfo | null;
  token: string;
  imagePath?: string;
  canonicalPath?: string;
  deepLink: string;
  invalidMessage: string;
}

export interface CardTarget {
  mediaType: MediaType;
  tmdbId: number;
  season?: number;
  episode?: number;
}

export interface OpenLinkShareMeta {
  title: string;
  description: string;
  imageAlt?: string;
  ogType: string;
}

export interface ShareTag {
  property?: string;
  name?: string;
  content: string;
}

const parseId = (raw: string | undefined): number => {
  const value = String(raw ?? "");
  if (!/^\d+$/.test(value)) return 0;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : 0;
};

const parseEpisode = (
  raw: string | undefined,
): { season: number; episode: number } | null => {
  const match = /^s(\d{1,3})e(\d{1,4})$/i.exec(String(raw ?? ""));
  if (!match) return null;
  const season = Number(match[1]);
  const episode = Number(match[2]);
  if (
    !Number.isSafeInteger(season) ||
    !Number.isSafeInteger(episode) ||
    season < 1 ||
    episode < 1
  ) {
    return null;
  }
  return { season, episode };
};

/** Builds an absolute site URL for a path without a leading slash. */
export const shareAssetUrl = (path: string | undefined): string | undefined =>
  path ? new URL(path, SITE_URL).toString() : undefined;

export const movieShareRoute = (rawId: string | undefined): MediaShareRoute => {
  const id = parseId(rawId);
  if (!id) return { valid: false, deepLink: "" };
  return {
    valid: true,
    tmdbId: id,
    imagePath: `share-card/movie/${id}`,
    canonicalPath: `movie/${id}`,
    deepLink: `cue://media/movie/${id}`,
    fallbackTitle: `Movie ${id}`,
  };
};

export const tvShareRoute = (rawId: string | undefined): MediaShareRoute => {
  const id = parseId(rawId);
  if (!id) return { valid: false, deepLink: "" };
  return {
    valid: true,
    tmdbId: id,
    imagePath: `share-card/tv/${id}`,
    canonicalPath: `tv/${id}`,
    deepLink: `cue://media/tv/${id}`,
    fallbackTitle: `TV show ${id}`,
  };
};

export const episodeShareRoute = (
  rawId: string | undefined,
  rawEpisode: string | undefined,
): MediaShareRoute => {
  const id = parseId(rawId);
  const parsed = parseEpisode(rawEpisode);
  if (!id || !parsed) return { valid: false, deepLink: "" };
  const label = `s${parsed.season}e${parsed.episode}`;
  return {
    valid: true,
    tmdbId: id,
    season: parsed.season,
    episode: parsed.episode,
    imagePath: `share-card/tv/${id}/${label}`,
    canonicalPath: `tv/${id}/${label}`,
    deepLink: `cue://media/tv/${id}`,
    fallbackTitle: `S${parsed.season}E${parsed.episode}`,
  };
};

export const clipShareRoute = (
  rawToken: string | undefined,
): ClipShareRoute => {
  const token = String(rawToken ?? "");
  const payload = decodeClipToken(token);
  const valid = Boolean(payload);
  const clip = payload
    ? {
        title: payload.title,
        note: payload.note,
        start: payload.start,
        end: payload.end,
      }
    : null;
  return {
    valid,
    payload,
    clip,
    token,
    imagePath: valid ? `share-card/clip/${token}` : undefined,
    canonicalPath: valid ? `clip/${token}` : undefined,
    deepLink: valid ? `cue://reel?shared=${encodeURIComponent(token)}` : "",
    invalidMessage:
      "This clip link is not valid. Ask for a new link from the Cue app.",
  };
};

export const cardTargetForSegments = (
  segments: string[],
): CardTarget | null => {
  const [kind, idPart, episodePart, ...rest] = segments;
  if (rest.length > 0) return null;

  if ((kind === "movie" || kind === "tv") && segments.length === 2) {
    const id = parseId(idPart);
    return id ? { mediaType: kind, tmdbId: id } : null;
  }

  if (kind === "tv" && idPart && episodePart && segments.length === 3) {
    const id = parseId(idPart);
    const parsed = parseEpisode(episodePart);
    return id && parsed
      ? {
          mediaType: "tv",
          tmdbId: id,
          season: parsed.season,
          episode: parsed.episode,
        }
      : null;
  }

  if (kind === "clip" && idPart && segments.length === 2) {
    const clip = decodeClipToken(idPart);
    if (!clip?.mediaType || !clip.tmdbId) return null;
    const target: CardTarget = {
      mediaType: clip.mediaType,
      tmdbId: clip.tmdbId,
    };
    if (clip.season != null) target.season = clip.season;
    if (clip.episode != null) target.episode = clip.episode;
    return target;
  }

  return null;
};

export const openLinkShareMeta = ({
  meta = null,
  clip = null,
  valid,
  fallbackTitle,
  fallbackNote,
  imageAlt,
}: {
  meta?: ShareMeta | null;
  clip?: ClipPageInfo | null;
  valid: boolean;
  fallbackTitle?: string;
  fallbackNote?: string;
  imageAlt?: string;
}): OpenLinkShareMeta => {
  const clipNote = clip?.note?.trim() || undefined;
  const clipTitle = clip?.title?.trim() || undefined;
  const title = meta
    ? metaTitle(meta)
    : clipTitle || (valid ? fallbackTitle || "Open in Cue" : "Open in Cue");
  const description = meta
    ? metaDescription(meta, clipNote)
    : clipNote ||
      fallbackNote ||
      (clip
        ? "A clip shared from Cue. Open the link to watch it in the app."
        : "Open a shared movie, show or episode in the Cue app.");
  const alt = imageAlt ?? (meta ? `${metaTitle(meta)} on Cue` : undefined);
  const ogType = meta
    ? meta.k === "tv"
      ? "video.tv_show"
      : "video.movie"
    : "website";
  return { title, description, imageAlt: alt, ogType };
};

export const buildShareTags = ({
  title,
  description,
  canonical,
  image,
  imageAlt,
  ogType = "website",
  site = SITE_URL,
}: {
  title: string;
  description: string;
  canonical: URL;
  image?: string;
  imageAlt?: string;
  ogType?: string;
  site?: URL | string;
}): ShareTag[] => {
  const custom = Boolean(image);
  const ogImage = image ? new URL(image, site) : new URL("og.png", site);
  const twitterImage = image ? ogImage : new URL("twitter.png", site);
  const alt = imageAlt ?? OG_IMAGE_ALT;
  return [
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: ogType },
    { property: "og:url", content: canonical.toString() },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: LOCALE },
    { property: "og:image", content: ogImage.toString() },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:site", content: TWITTER_HANDLE },
    { name: "twitter:creator", content: TWITTER_HANDLE },
    { name: "twitter:image", content: twitterImage.toString() },
    { name: "twitter:image:type", content: "image/png" },
    { name: "twitter:image:width", content: "1200" },
    { name: "twitter:image:height", content: custom ? "630" : "600" },
    { name: "twitter:image:alt", content: alt },
  ];
};
