import type { MediaType } from "@/types/movie";
import bundledCues from "../../../cues.json";

// One Cue: a title picked by hand for the shelf. The list ships with the app
// in `cues.json` at the repo root and can be replaced by a newer copy at
// startup (see cueSource.ts).
export interface Cue {
  tmdbId: number;
  type: MediaType;
  /** Short line that explains the pick; shown on the Cues screen. */
  why?: string;
  /** Search aliases: short names, common spellings, other languages. */
  aliases?: string[];
  /** Entries with the same franchise are treated as related. */
  franchise?: string;
}

const isMediaType = (value: unknown): value is MediaType =>
  value === "movie" || value === "tv";

const clean = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

/**
 * Turns any JSON that claims to hold Cues into a clean list. Bad rows are
 * dropped, and a title can appear only once. A file that holds no usable row
 * gives an empty list, so the caller keeps the list it already has.
 */
export const readCueList = (raw: unknown): Cue[] => {
  const rows = Array.isArray(raw)
    ? raw
    : (raw as { cues?: unknown } | null)?.cues;
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const cues: Cue[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const entry = row as Record<string, unknown>;
    const tmdbId = Number(entry.tmdbId);
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) continue;
    if (!isMediaType(entry.type)) continue;
    const key = `${entry.type}:${tmdbId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const aliases = Array.isArray(entry.aliases)
      ? entry.aliases.filter(
          (alias): alias is string => typeof alias === "string",
        )
      : undefined;
    cues.push({
      tmdbId,
      type: entry.type,
      why: clean(entry.why),
      aliases: aliases?.length ? aliases : undefined,
      franchise: clean(entry.franchise),
    });
  }
  return cues;
};

/** The list that ships with the app. */
export const BUNDLED_CUES: Cue[] = readCueList(bundledCues);

// The list in use. cueSource.ts swaps it for a newer copy when it finds one.
let activeCues: Cue[] = BUNDLED_CUES;

export const getCues = (): Cue[] => activeCues;

export const setCues = (list: Cue[]): void => {
  if (list.length > 0) activeCues = list;
};

/** The franchise of a title, when the title is a Cue. */
export const franchiseFor = (media: {
  mediaType: MediaType;
  tmdbId: number;
}): string | undefined =>
  activeCues.find(
    (cue) => cue.type === media.mediaType && cue.tmdbId === media.tmdbId,
  )?.franchise;
