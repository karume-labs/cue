import { memo } from "react";
import { MovieDownloadCardComponentContent } from "@/features/downloads/components/MovieDownloadCardComponentContent";
import {
  type MovieDownloadCardProps,
  useMovieDownloadCardComponentState,
} from "@/features/downloads/components/MovieDownloadCardComponentState";

export { DownloadCardSkeleton } from "@/features/downloads/components/MovieDownloadCardComponentState";

const MovieDownloadCardComponent = (props: MovieDownloadCardProps) => {
  const state = useMovieDownloadCardComponentState(props);
  return <MovieDownloadCardComponentContent state={state} />;
};

export const MovieDownloadCard = memo(MovieDownloadCardComponent);
