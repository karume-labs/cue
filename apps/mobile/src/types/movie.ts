export type MediaType = "movie" | "tv";

export type TorrentKind = "movie" | "series" | "season" | "episode";
export type TorrentSource = "tpb" | "yts" | "eztv" | "nyaa";

export interface MovieTorrent {
  url: string;
  magnet?: string;
  hash: string;
  quality: string;
  type: string;
  seeds: number;
  peers: number;
  size: string;
  size_bytes: number;
  date_uploaded: string;
  date_uploaded_unix: number;
  /** Provider that returned this source, and its id there when known. */
  source?: TorrentSource;
  sourceId?: string;
  uploader?: string;
  /** Provider metadata used to judge source health. */
  fileCount?: number;
  downloads?: number;
  comments?: number;
  trusted?: boolean;
  // Structured metadata, populated by structureTorrents in services/torrents.ts
  kind?: TorrentKind;
  season?: number;
  episode?: number;
  episodeEnd?: number;
  label?: string;
}

// One video file inside a torrent, as reported by TorrentDaemon.probeTorrent.
export interface TorrentFileInfo {
  index: number;
  path: string;
  size: number;
  video: boolean;
}

// Episode metadata from TMDB (`/tv/{id}/season/{n}`).
export interface TvEpisode {
  id: number;
  name: string;
  episodeNumber: number;
  seasonNumber: number;
  airDate: string;
  overview: string;
  rating: number; // 0–10
  runtime: number; // minutes
  stillUrl: string;
}

export interface Movie {
  // Composite, collision-safe id: `${mediaType}:${tmdbId}`
  id: string;
  mediaType: MediaType;
  tmdbId: number;
  imdb_id?: string;
  title: string;
  title_english: string;
  year: number;
  rating: number; // 0–10
  runtime: number; // minutes (movie runtime / avg episode runtime for TV)
  genres: string[];
  /** TMDB keywords, when the detail record has them. */
  keywords?: string[];
  summary: string;
  description_full: string;
  language: string;
  status?: string;
  /** Full release date (`YYYY-MM-DD`) when the source has it. */
  releaseDate?: string;
  numberOfSeasons?: number;
  /** Air date of the latest episode (TV only), as `YYYY-MM-DD`. */
  lastEpisodeAir?: string;
  small_cover_image: string;
  medium_cover_image: string;
  large_cover_image: string;
  background_image: string;
  torrents: MovieTorrent[];
}

export interface MovieResponse {
  status: string;
  status_message: string;
  data: {
    movie_count: number;
    limit: number;
    page_number: number;
    movies: Movie[];
  };
}
