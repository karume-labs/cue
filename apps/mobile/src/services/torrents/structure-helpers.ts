import { pad2 } from "@/services/torrents/parsing";
import type { TorrentKind } from "@/types/movie";

export const EPISODE_RANGE_RE =
  /S(\d{1,2})[\s._-]{0,2}[EeXx](\d{1,3})(?:\s*[-–]\s*[EeXx]?(\d{1,3})|\b[\s._-]{0,2}[EeXx](\d{1,3}))?/;

export const EPISODE_RE = /S(\d{1,2})[\s._-]{0,2}[EeXx](\d{1,3})/;

export const SEASON_WORD_RE = /\bSeason\s*(\d{1,2})\b/i;

export const SEASON_RANGE_RE = /S(\d{1,2})\s*[-–]\s*S?(\d{1,2})\b/i;

export const LONE_SEASON_RE = /(^|[^A-Za-z0-9-])S(\d{1,2})\b(?!\s*[EeXx])/i;

export const SERIES_RE =
  /\b(?:complete(?: series)?|full(?: series)?|all seasons?)\b/i;

export const EPISODE_WORD_RE =
  /\b(?:cap(?:i|í|&iacute;)tulo|epis(?:o|ó|&oacute;)dio)\s*0*(\d{1,3})\b/i;

export const ANIME_BRACKET_RE = /\[(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\]/;

export const ANIME_TRAIL_RE = /\b(\d{1,3})(?:[vV]\d)?\s*$/;

export interface StructuredMeta {
  kind: TorrentKind;
  season?: number;
  episode?: number;
  episodeEnd?: number;
  label: string;
}

export const parseTvName = (name: string): StructuredMeta => {
  // SxxExx-Eyy range
  const range = name.match(EPISODE_RANGE_RE);
  if (range) {
    const season = Number(range[1]);
    const episode = Number(range[2]);
    const episodeEnd = Number(range[3] ?? range[4]);
    if (episodeEnd && episodeEnd > episode) {
      return {
        kind: "episode",
        season,
        episode,
        episodeEnd,
        label: `S${pad2(season)}E${pad2(episode)}-E${pad2(episodeEnd)}`,
      };
    }
  }

  // SxxExx
  const episode = name.match(EPISODE_RE);
  if (episode) {
    const season = Number(episode[1]);
    const ep = Number(episode[2]);
    return {
      kind: "episode",
      season,
      episode: ep,
      label: `S${pad2(season)}E${pad2(ep)}`,
    };
  }

  // "Season N" or lone "Sxx" → season pack
  const seasonWord = name.match(SEASON_WORD_RE);
  if (seasonWord) {
    return {
      kind: "season",
      season: Number(seasonWord[1]),
      label: `Season ${Number(seasonWord[1])}`,
    };
  }

  // Multi-season range packs: "S01-S09", "S1-7"
  const seasonRange = name.match(SEASON_RANGE_RE);
  if (seasonRange) {
    const start = Number(seasonRange[1]);
    const end = Number(seasonRange[2]);
    if (end > start) {
      return {
        kind: "series",
        label: `Seasons ${pad2(start)}–${pad2(end)}`,
      };
    }
  }

  // Lone "Sxx" - prefix group excludes scene tags like "-S20"
  const loneSeason = name.match(LONE_SEASON_RE);
  if (loneSeason) {
    const s = Number(loneSeason[2]);
    return {
      kind: "season",
      season: s,
      label: `Season ${s}`,
    };
  }

  // complete / full / all seasons, no season token → full series
  if (SERIES_RE.test(name)) {
    return { kind: "series", label: "Full series" };
  }

  // "Capitulo 12" / "Episodio 12" → season 1, episode 12
  const episodeWord = name.match(EPISODE_WORD_RE);
  if (episodeWord) {
    const ep = Number(episodeWord[1]);
    return {
      kind: "episode",
      season: 1,
      episode: ep,
      label: `S01E${pad2(ep)}`,
    };
  }

  // Anime-style numeric episode in brackets or trailing
  const bracket = name.match(ANIME_BRACKET_RE);
  if (bracket) {
    const ep = Number(bracket[1]);
    const episodeEnd = bracket[2] ? Number(bracket[2]) : undefined;
    if (episodeEnd && episodeEnd > ep) {
      return {
        kind: "episode",
        episode: ep,
        episodeEnd,
        label: `E${pad2(ep)}-E${pad2(episodeEnd)}`,
      };
    }
    return { kind: "episode", episode: ep, label: `E${pad2(ep)}` };
  }
  const trail = name.match(ANIME_TRAIL_RE);
  if (trail) {
    return {
      kind: "episode",
      episode: Number(trail[1]),
      label: `E${pad2(Number(trail[1]))}`,
    };
  }

  const truncated = name.length > 40 ? `${name.slice(0, 40).trimEnd()}…` : name;
  return { kind: "episode", label: truncated || name };
};
