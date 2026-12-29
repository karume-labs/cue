import { memo } from "react";
import { MovieCardComponentContent } from "@/components/core/MovieCardComponentContent";
import {
  type MovieCardProps,
  useMovieCardComponentState,
} from "@/components/core/MovieCardComponentState";

export { SkeletonCard } from "@/components/core/MovieCardComponentState";

const MovieCardComponent = (props: MovieCardProps) => {
  const state = useMovieCardComponentState(props);
  return <MovieCardComponentContent state={state} />;
};

export const MovieCard = memo(MovieCardComponent);
