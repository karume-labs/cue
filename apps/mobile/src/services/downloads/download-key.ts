import type { Movie, MovieTorrent } from "@/types/movie";

export const downloadKey = (
  movie: Movie,
  torrent: MovieTorrent,
  fileIndex?: number,
): string =>
  fileIndex != null
    ? `${movie.id}:${torrent.hash}:${fileIndex}`
    : `${movie.id}:${torrent.hash}`;
