import { SITE_URL } from "@/lib/constants";
import { SHARE_CARD_VERSION } from "@/lib/share-meta";
import {
  decodeMomentToken,
  type MomentTokenPayload,
} from "@/lib/share-moment-token";

import {
  parseEpisode,
  parseId,
  parseShowRef,
} from "@/lib/share-preview-helpers";
import type { MomentPageInfo } from "@/lib/share-preview-helpers-2";

export type { CardTarget } from "@/lib/share-preview-helpers";
export { cardTargetForSegments } from "@/lib/share-preview-helpers";
export type {
  OpenLinkShareMeta,
  ShareTag,
} from "@/lib/share-preview-helpers-2";
export {
  buildShareTags,
  openLinkShareMeta,
} from "@/lib/share-preview-helpers-2";
export type { MomentPageInfo };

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

export interface MomentShareRoute {
  valid: boolean;
  payload: MomentTokenPayload | null;
  moment: MomentPageInfo | null;
  token: string;
  imagePath?: string;
  canonicalPath?: string;
  deepLink: string;
  invalidMessage: string;
}

/** Builds an absolute site URL for a path without a leading slash. */
export const shareAssetUrl = (path: string | undefined): string | undefined =>
  path ? new URL(path, SITE_URL).toString() : undefined;

export const movieShareRoute = (rawId: string | undefined): MediaShareRoute => {
  const id = parseId(rawId);
  if (!id) return { valid: false, deepLink: "" };
  return {
    valid: true,
    tmdbId: id,
    imagePath: `share-card/movie/${id}?v=${SHARE_CARD_VERSION}`,
    canonicalPath: `movie/${id}`,
    deepLink: `cue://media/movie/${id}`,
    fallbackTitle: `Movie ${id}`,
  };
};

export const tvShareRoute = (rawId: string | undefined): MediaShareRoute => {
  const ref = parseShowRef(rawId);
  if (!ref) return { valid: false, deepLink: "" };
  const { tmdbId: id, slug } = ref;
  return {
    valid: true,
    tmdbId: id,
    imagePath: `share-card/tv/${id}?v=${SHARE_CARD_VERSION}`,
    canonicalPath: `tv/${slug ?? id}`,
    deepLink: `cue://media/tv/${id}`,
    fallbackTitle: `TV show ${id}`,
  };
};

export const episodeShareRoute = (
  rawId: string | undefined,
  rawEpisode: string | undefined,
): MediaShareRoute => {
  const ref = parseShowRef(rawId);
  const parsed = parseEpisode(rawEpisode);
  if (!ref || !parsed) return { valid: false, deepLink: "" };
  const { tmdbId: id, slug } = ref;
  const label = `s${parsed.season}e${parsed.episode}`;
  return {
    valid: true,
    tmdbId: id,
    season: parsed.season,
    episode: parsed.episode,
    imagePath: `share-card/tv/${id}/${label}?v=${SHARE_CARD_VERSION}`,
    canonicalPath: `tv/${slug ?? id}/${label}`,
    deepLink: `cue://media/tv/${id}?season=${parsed.season}&episode=${parsed.episode}`,
    fallbackTitle: `S${parsed.season}E${parsed.episode}`,
  };
};

export const momentShareRoute = (
  rawToken: string | undefined,
): MomentShareRoute => {
  const token = String(rawToken ?? "");
  const payload = decodeMomentToken(token);
  const valid = Boolean(payload);
  const moment = payload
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
    moment,
    token,
    imagePath: valid
      ? `share-card/moment/${token}?v=${SHARE_CARD_VERSION}`
      : undefined,
    canonicalPath: valid ? `moment/${token}` : undefined,
    deepLink: valid ? `cue://reel?shared=${encodeURIComponent(token)}` : "",
    invalidMessage:
      "This moment link is not valid. Ask for a new link from the Cue app.",
  };
};
