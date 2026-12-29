import type { Movie } from "@/types/movie";

export interface ResumeTarget {
  season: number;
  episode: number;
}

export interface MovieCardProps {
  movie: Movie;
  onPress?: () => void;
  /** True for a title Cueed by hand: draws the "Cue" label. */
  isCue?: boolean;
  /** For in-progress shows: the exact episode to resume directly. */
  resumeTarget?: ResumeTarget;
  /** Shows the episode label and watched percent, used by Continue Watching cards. */
  showResumeInfo?: boolean;
  /** Shows a remove button, used by the Continue Watching rows. */
  onRemove?: () => void;
}
