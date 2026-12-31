import { decodeMomentToken } from "@/lib/share-moment-token";
import type { MediaType } from "@/lib/tmdb-meta";

export interface CardTarget {
  mediaType: MediaType;
  tmdbId: number;
  season?: number;
  episode?: number;
}

export const parseId = (raw: string | undefined): number => {
  const value = String(raw ?? "");
  if (!/^\d+$/.test(value)) return 0;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : 0;
};

export const SHOW_SLUG_MAX_LENGTH = 48;

export interface ShowRef {
  tmdbId: number;
  slug?: string;
}

export const parseShowRef = (raw: string | undefined): ShowRef | null => {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const id = parseId(value);
    return id ? { tmdbId: id } : null;
  }
  if (value.length > SHOW_SLUG_MAX_LENGTH) return null;
  const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)-(\d+)$/i.exec(value);
  if (!match) return null;
  const id = parseId(match[2]);
  if (!id) return null;
  return { tmdbId: id, slug: value.toLowerCase() };
};

export const parseEpisode = (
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

export const cardTargetForSegments = (
  segments: string[],
): CardTarget | null => {
  const [kind, idPart, episodePart, ...rest] = segments;
  if (rest.length > 0) return null;

  if ((kind === "movie" || kind === "tv") && segments.length === 2) {
    const id =
      kind === "tv" ? (parseShowRef(idPart)?.tmdbId ?? 0) : parseId(idPart);
    return id ? { mediaType: kind, tmdbId: id } : null;
  }

  if (kind === "tv" && idPart && episodePart && segments.length === 3) {
    const id = parseShowRef(idPart)?.tmdbId ?? 0;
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

  if (kind === "moment" && idPart && segments.length === 2) {
    const moment = decodeMomentToken(idPart);
    if (!moment?.mediaType || !moment.tmdbId) return null;
    const target: CardTarget = {
      mediaType: moment.mediaType,
      tmdbId: moment.tmdbId,
    };
    if (moment.season != null) target.season = moment.season;
    if (moment.episode != null) target.episode = moment.episode;
    return target;
  }

  return null;
};
