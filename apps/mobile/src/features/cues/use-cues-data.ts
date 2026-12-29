import { create } from "zustand";
import type { CueCandidate } from "@/features/cues/blend";
import type { Cue } from "@/features/cues/cue-data";
import { cueCacheKey, readCue } from "@/services/tmdb/cue-cache";
import { fetchMediaDetail } from "@/services/tmdb/endpoints";
import type { MediaType, Movie } from "@/types/movie";

export const cueKeys = {
  all: ["cues"] as const,
  detail: (type: string, tmdbId: number) =>
    [...cueKeys.all, "detail", type, tmdbId] as const,
};

// One shared cache for every Cue. Before this, each hook on each screen read
// the 35 Cue files from disk again and started 35 queries again. A screen with
// three Cue rows did that 105 times, which held the JS thread during a screen
// switch. Now the work runs once per list and every screen reads the result.
export const useCueDetailsStore = create<{
  candidates: CueCandidate[];
  isLoading: boolean;
}>(() => ({ candidates: [], isLoading: false }));

const detailCache = new Map<string, Movie>();
let activeList: Cue[] | null = null;
let scheduled = false;
let loadToken = 0;

const cueDetailKey = (cue: Cue) => `${cue.type}:${cue.tmdbId}`;

// A Cue's full detail record, already loaded for the Cue rows. Detail and
// player screens read it so a card tapped from the listing draws at once.
export const getCueMovie = (
  mediaType: MediaType,
  tmdbId: number,
): Movie | undefined => detailCache.get(`${mediaType}:${tmdbId}`);

// The background preload calls this when it writes a Cue file, so a Cue that
// arrives later still shows up without waiting for the next app start.
export const primeCueMovie = (type: string, tmdbId: number, movie: Movie) => {
  detailCache.set(`${type}:${tmdbId}`, movie);
  if (activeList) publishCandidates(activeList);
};

const publishCandidates = (list: Cue[]) => {
  const candidates: CueCandidate[] = [];
  for (const cue of list) {
    const movie = detailCache.get(cueDetailKey(cue));
    if (movie) candidates.push({ cue, movie });
  }
  useCueDetailsStore.setState({ candidates });
};

const loadCueDetails = (list: Cue[]) => {
  const token = ++loadToken;
  for (const cue of list) {
    const key = cueDetailKey(cue);
    if (detailCache.has(key)) continue;
    const cached = readCue<Movie>(cueCacheKey(cue.type, cue.tmdbId));
    if (cached) detailCache.set(key, cached);
  }
  publishCandidates(list);
  const missing = list.filter((cue) => !detailCache.has(cueDetailKey(cue)));
  if (missing.length === 0) {
    useCueDetailsStore.setState({ isLoading: false });
    return;
  }
  useCueDetailsStore.setState({ isLoading: true });
  let remaining = missing.length;
  for (const cue of missing) {
    fetchMediaDetail(cue.type, cue.tmdbId)
      .then((movie) => {
        if (token !== loadToken) return;
        detailCache.set(cueDetailKey(cue), movie);
        publishCandidates(list);
      })
      .catch(() => {
        // Keep this Cue out of the rows. The background preload retries the
        // missing Cue file and the next app start reads it.
      })
      .finally(() => {
        if (token !== loadToken) return;
        remaining -= 1;
        if (remaining === 0) useCueDetailsStore.setState({ isLoading: false });
      });
  }
};

export const ensureCueDetails = (list: Cue[]) => {
  if (activeList === list) return;
  activeList = list;
  // Let the first frame paint before the one-time disk read and requests.
  if (scheduled) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    const current = activeList;
    if (!current) return;
    // Always publish the current list. A list that changed away and back to the
    // same value must still replace whatever the store holds now.
    loadCueDetails(current);
  }, 50);
};
