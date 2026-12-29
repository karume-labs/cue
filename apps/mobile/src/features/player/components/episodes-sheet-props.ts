import type { Movie } from "@/types/movie";

export interface EpisodesSheetProps {
  movie: Movie;
  initialSeason: number;
  onSelect: (season: number, episode: number) => void;
}
