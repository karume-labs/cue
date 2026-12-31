import type { Movie } from "@/types/movie";
import type { Playlist, PlaylistItem } from "@/types/playlist";

export interface DownloadState {
  // Store key: `${movie.id}:${torrent.hash}`
  id: string;
  movie: Movie;
  state: "queued" | "downloading" | "complete" | "paused";
  progress: number;
  speed: number;
  totalBytes?: number;
  localVideoPath?: string;
  localSubtitlePath?: string;
  // When only one file of a multi-file torrent (season pack) is downloaded,
  // these identify it so progress and file resolution stay on target.
  torrentFileIndex?: number;
  torrentFileName?: string;
}

export interface SubtitlePreferences {
  fontSize: number;
  color: string;
  backgroundOpacity: number; // 0.0–1.0
  enabled: boolean;
  delay: number; // seconds, applied at cue lookup time
  /** Where the subtitle line sits: percent of the screen height measured
      from the bottom edge (2 = lowest, 80 = near the top). */
  position: number;
}

export type CueLevel = "off" | "light" | "standard" | "heavy";
export type SourcePickMode = "auto" | "manual";
export type HistoryViewMode = "show" | "season" | "episode" | "franchise";

export type DownloadMode = "batch" | "oneAtATime";
export interface AppSettings {
  isOfflineMode: boolean;
  subtitlePrefs: SubtitlePreferences;
  playbackRate: number;
  /** Preferred quality for one-tap play ("2160p" | "1080p" | "720p" | "480p"). */
  preferredQuality: string;
  /** How the player fits the video: "fit" keeps the frame, "fill" crops it. */
  playerFit: "fit" | "fill";
  /** How often the curated picks take a slot in a row. */
  cuesLevel: CueLevel;
  /** App colour theme. Device follows the phone's light or dark setting. */
  theme: ThemeMode;
  /** Show small credits for the developer's other projects, at rest moments. */
  creditsEnabled: boolean;
  /** Save the playback position and watched state to the watch history. */
  watchHistoryEnabled: boolean;
  /** The global grouping of the Watch History screen. */
  historyViewMode: HistoryViewMode;
  /** Per-title view choices, keyed by history group key. */
  historyViewOverrides: Record<string, HistoryViewMode>;
  /** Run all downloads at once, or one after another. */
  downloadMode: DownloadMode;
  /** Show the Home card that asks the user to star the GitHub repo. */
  starNudgeEnabled: boolean;
  /** What Cue does about earlier episodes when one starts mid-show. */
  markPreviousEpisodes?: PreviousEpisodesChoice;
  helpersEnabled: boolean;
  sourcePickMode: SourcePickMode;
}

export type PreviousEpisodesChoice = "ask" | "always" | "never";
export type ThemeMode = "device" | "light" | "dark";

export interface WatchHistoryEntry {
  currentTime: number;
  movie?: Movie;
  /** True when the user marked this episode/film as watched by hand. */
  watched?: boolean;
  /** Last time the entry changed. Used for the 30-day recency term. */
  updatedAt?: number;
}

export interface AppState {
  bookmarks: Movie[];
  /** Titles the user liked with the heart on the detail screen. */
  likedShows: Movie[];
  /** The last search queries, newest first. */
  searchHistory: string[];
  watchHistory: Record<string, WatchHistoryEntry>;
  downloads: Record<string, DownloadState>;
  settings: AppSettings;
  /** Pick keys (`movie:123`) the user marked "Not interested". */
  hiddenCues: string[];
  /** Media ids the user removed from Continue Watching by hand. */
  hiddenContinueWatching: string[];
  /** Last automatic monthly Cue reset (ms since epoch). */
  lastCuesResetAt?: number;
  playlists: Playlist[];
  /** Unreleased titles the user asked Cue to remind about on release day. */
  releaseReminders: Record<string, Movie>;
  /** True once the user said they starred the repository on GitHub. */
  repoStarred: boolean;

  toggleBookmark: (movie: Movie) => void;
  toggleLiked: (movie: Movie) => void;
  /** Adds a query to the search history, newest first, without repeats. */
  addSearchToHistory: (query: string) => void;
  clearSearchHistory: () => void;
  addReleaseReminder: (movie: Movie) => void;
  removeReleaseReminder: (movieId: string) => void;
  /** Stops the GitHub star nudge for good on this phone. */
  markRepoStarred: () => void;
  updateWatchHistory: (
    movieId: string,
    currentTime: number,
    movie?: Movie,
  ) => void;
  /** Marks a key watched (moves it to 100%) or unwatched (clears progress). */
  setWatched: (
    key: string,
    watched: boolean,
    movie: Movie | undefined,
    durationSeconds: number,
  ) => void;
  /** Marks earlier episodes watched in one update, without copying the movie
      into every entry; the show-level slot keeps one copy for lookups. */
  markEpisodesWatched: (
    mediaId: string,
    movie: Movie | undefined,
    entries: { key: string; durationSeconds: number }[],
  ) => void;
  /** Deletes one history entry (an episode also clears its show-level slot). */
  removeWatchHistoryEntry: (key: string) => void;
  /** Hides one title from Continue Watching until it is played again. */
  hideFromContinueWatching: (mediaId: string) => void;
  /** Puts a hidden title back in Continue Watching. */
  unhideFromContinueWatching: (mediaId: string) => void;
  /** Deletes every watch history entry and shows every title again. */
  clearWatchHistory: () => void;
  updateDownloadState: (movieId: string, state: Partial<DownloadState>) => void;
  removeDownload: (movieId: string) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  hideCue: (key: string) => void;
  unhideCue: (key: string) => void;
  resetHiddenCues: () => void;
  /** Puts Cues back to their strongest settings (Heavy, nothing hidden). */
  resetCuesPreferences: (at?: number) => void;
  updateSubtitlePrefs: (prefs: Partial<SubtitlePreferences>) => void;
  createPlaylist: (name: string, items: PlaylistItem[]) => string;
  renamePlaylist: (playlistId: string, name: string) => void;
  removePlaylist: (playlistId: string) => void;
  removePlaylistItems: (playlistId: string, itemIds: string[]) => void;
}
