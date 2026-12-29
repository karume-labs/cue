import {
  resolveEpisodeSource,
  resolveMovieSource,
} from "@/features/media/services/pick-source/episode-source";
import {
  openSources,
  pushToPlayer,
} from "@/features/media/services/pick-source/route-builder";
import { shouldAutoPickSource } from "@/features/media/services/pick-source/source-pick-mode";
import { isUnreleased } from "@/features/media/utils/release";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { Movie } from "@/types/movie";

// Auto-picks the best healthy playable source (torrent, and optionally one
// file inside a season/series pack) for a title or a specific episode, then
// builds the player route. When the user chose manual source picking, the
// existing source screen opens with the same target instead.

// One-tap play for a movie.
export const playMovie = (
  movie: Movie,
  preferredQuality?: string,
  resume = false,
): void => {
  // Not out yet: there is no source to play, so the tap does nothing.
  if (isUnreleased(movie)) return;
  if (!shouldAutoPickSource()) {
    openSources(movie, "stream");
    return;
  }
  const source = resolveMovieSource(movie, preferredQuality);
  if (!source) {
    openSources(movie, "stream");
    return;
  }
  pushToPlayer(movie, {
    mode: "stream",
    magnet: source.magnet ?? magnetFromHash(source.hash, movie.title),
    hash: source.hash,
    resume,
  });
};

export interface PlayEpisodeOptions {
  preferredQuality?: string;
  /** Start at the saved position without a second prompt. */
  resume?: boolean;
  onLoading?: (loading: boolean) => void;
  /** Called instead of opening the sources screen when no source resolves. */
  onNoSource?: () => void;
  /** Skip the earlier-episode prompt (the next episode inside the player). */
  skipCatchUp?: boolean;
}

export const playEpisode = async (
  movie: Movie,
  season: number,
  episode: number,
  options?: PlayEpisodeOptions,
): Promise<void> => {
  if (!shouldAutoPickSource()) {
    if (options?.onNoSource) {
      options.onNoSource();
      return;
    }
    openSources(movie, "stream", { season, episode });
    return;
  }
  options?.onLoading?.(true);
  try {
    const resolved = await resolveEpisodeSource(
      movie,
      season,
      episode,
      options?.preferredQuality,
    );
    if (resolved) {
      pushToPlayer(movie, {
        mode: "stream",
        magnet:
          resolved.torrent.magnet ??
          magnetFromHash(resolved.torrent.hash, movie.title),
        hash: resolved.torrent.hash,
        fileIndex: resolved.file?.index,
        season,
        episode,
        resume: options?.resume,
        skipCatchUp: options?.skipCatchUp,
      });
      return;
    }
    if (options?.onNoSource) {
      options.onNoSource();
      return;
    }
    openSources(movie, "stream", { season, episode });
  } finally {
    options?.onLoading?.(false);
  }
};
