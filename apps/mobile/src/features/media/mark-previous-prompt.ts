import { create } from "zustand";
import { markPreviousEpisodesWatched } from "@/features/media/services/pick-source/mark-previous-watched";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Movie, TvEpisode } from "@/types/movie";

// Asks before earlier episodes are marked as watched. When an episode starts
// in the middle of a show, the user decides in a bottom sheet first; the
// player opens only after that choice. A saved Settings choice (always or
// never) skips the sheet and does what the user picked.

export interface MarkPromptRequest {
  movie: Movie;
  season: number;
  episode: number;
  currentSeasonEpisodes?: TvEpisode[];
  /** Opens the player. Runs right after the choice (or at once when set). */
  onProceed: () => void;
}

interface MarkPromptState {
  pending: MarkPromptRequest | null;
  /** True while the user is on Settings to change the Earlier episodes choice. */
  editingSettings: boolean;
  request: (request: MarkPromptRequest) => void;
  /** Keeps the prompt pending but hides its sheet while Settings is open. */
  editSettings: () => void;
  /** Shows the pending prompt again when the user returns to the show. */
  resumeAfterSettings: () => void;
  /** Closes the prompt without a choice and without opening the player. */
  cancel: () => void;
  /** The user chose: true marks earlier episodes, false leaves them alone. */
  resolve: (mark: boolean) => void;
}

const markInBackground = (request: MarkPromptRequest, mark: boolean) => {
  if (!mark) return;
  void markPreviousEpisodesWatched({
    movie: request.movie,
    season: request.season,
    episode: request.episode,
    currentSeasonEpisodes: request.currentSeasonEpisodes,
  });
};

export const useMarkPromptStore = create<MarkPromptState>((set, get) => ({
  pending: null,
  editingSettings: false,
  request: (request) => {
    const { movie, season, episode } = request;
    const hasEarlier = movie.mediaType === "tv" && (season > 1 || episode > 1);
    if (!hasEarlier) {
      request.onProceed();
      return;
    }
    const mode = useAppStore.getState().settings.markPreviousEpisodes ?? "ask";
    if (mode === "always" || mode === "never") {
      markInBackground(request, mode === "always");
      request.onProceed();
      return;
    }
    // One prompt at a time: a second tap while it is open is ignored.
    if (get().pending) return;
    set({ pending: request, editingSettings: false });
  },
  editSettings: () => {
    if (get().pending) set({ editingSettings: true });
  },
  resumeAfterSettings: () => {
    set({ editingSettings: false });
  },
  cancel: () => {
    if (get().editingSettings) return;
    set({ pending: null });
  },
  resolve: (mark) => {
    const request = get().pending;
    if (!request) return;
    set({ pending: null, editingSettings: false });
    markInBackground(request, mark);
    request.onProceed();
  },
}));

/** Call before a player opens for a TV episode. */
export const requestEpisodePlay = (request: MarkPromptRequest): void => {
  useMarkPromptStore.getState().request(request);
};
