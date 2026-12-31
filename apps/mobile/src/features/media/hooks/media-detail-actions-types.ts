import type { Movie, TvEpisode } from "@/types/movie";

export interface UseMediaDetailActionsOptions {
  movie: Movie | undefined;
  mediaId: string;
  seasons: number[];
  activeSeason: number | undefined;
  activeEpisodes: TvEpisode[] | undefined;
  preferredQuality: string;
  setLoadingEpisode: (key: string | null) => void;
}
