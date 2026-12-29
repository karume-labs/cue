import type { Movie, MovieTorrent } from "@/types/movie";

export const makeMovie = (overrides: Partial<Movie> = {}): Movie => ({
  id: "movie:1",
  mediaType: "movie",
  tmdbId: 1,
  title: "Test Movie",
  title_english: "Test Movie",
  year: 2024,
  rating: 7,
  runtime: 100,
  genres: [],
  summary: "",
  description_full: "",
  language: "en",
  small_cover_image: "",
  medium_cover_image: "",
  large_cover_image: "",
  background_image: "",
  torrents: [],
  ...overrides,
});

export const makeTorrent = (
  overrides: Partial<MovieTorrent> = {},
): MovieTorrent => ({
  url: "https://example.com/torrent",
  hash: "hash",
  quality: "1080p",
  type: "movie",
  seeds: 0,
  peers: 0,
  size: "1 GB",
  size_bytes: 1_000_000_000,
  date_uploaded: "2024-01-01 00:00:00",
  date_uploaded_unix: 1_704_067_200,
  ...overrides,
});
