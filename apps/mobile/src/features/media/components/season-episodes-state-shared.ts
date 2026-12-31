import type { ScrubPhase } from "@/components/ui/QuickScrollBar";
import type { EpisodeScrubRange } from "@/features/media/hooks/use-episode-scrubber";
import type { Movie, TvEpisode } from "@/types/movie";

export const PAGE_SIZE = 50;

export const noScroll = () => 0;

export const ignoreScroll = () => {};

export interface SeasonEpisodesSectionProps {
  movie: Movie | null;
  season: number;
  episodes: TvEpisode[] | undefined;
  isLoading: boolean;
  /** "season:episode" key currently resolving a source (spinner on play). */
  loadingEpisode?: string | null;
  /** "season:episode" key currently resolving a source for download. */
  loadingDownloadEpisode?: string | null;
  onPlayEpisode: (episode: TvEpisode) => void;
  onDownloadEpisode?: (episode: TvEpisode) => void;
  onOpenSources?: (episode: TvEpisode) => void;
  searchQuery: string;
  sortBy: SortKey;
  status?: EpisodeStatusFilter;
  /** Show SxEy on each row when results come from more than one season. */
  showSeasonBadge?: boolean;
  /** Episode a deep link asked for: scroll there and flash the row. */
  targetEpisode?: { episode: number; focus: string } | null;
  /** Lets the screen scroll its scroll view to the target row. */
  onRevealEpisode?: (
    measureInWindow: (callback: (x: number, y: number) => void) => void,
  ) => void;
  /** Reports the number of episodes in the list to scrub through. */
  onEpisodeCountChange?: (count: number) => void;
  /** Current scroll offset of the scroll view that holds this section. */
  getScrollY?: () => number;
  /** Moves that scroll view to a content offset. */
  scrollToY?: (y: number, animated: boolean) => void;
  /** Reports where the rows sit in the scroll content, or null when none show. */
  onScrubRange?: (range: EpisodeScrubRange | null) => void;
}

export interface SeasonEpisodesSectionHandle {
  /** Bubble text for the episode at a 0-based list index, for example "E12". */
  labelAt: (index: number) => string;
  /** Scrolls the screen to the episode at a 0-based list index. */
  jumpTo: (index: number, phase: ScrubPhase) => void;
}

export type SortKey = "episode" | "rating" | "date";

export type EpisodeStatusFilter = "all" | "watched" | "unwatched";
