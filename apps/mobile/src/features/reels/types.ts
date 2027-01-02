// One moment in the reel: a moment, flattened so the reel screen and its slide
// do not have to know which store the item came from.

export interface ReelEntry {
  id: string;
  /** The show or film, e.g. "President Curtis". */
  title: string;
  /** The words the user typed when they saved the moment. */
  note?: string;
  categoryId?: string;
  categoryName?: string;
  /** How many times the moment was played again after it ended. */
  rewatchCount?: number;
  /** "S01E02" or the date, shown small above the title. */
  label?: string;
  /** Start of the moment inside the file, in seconds. */
  start: number;
  /** End of the moment. Missing means "to the end of the file". */
  end?: number;
  liked: boolean;
  /** A still from inside the range, shown while the video loads. */
  poster?: string;
  /** "photo" shows a still image page instead of a video. */
  kind?: "video" | "photo";
  /** Every photo of a carousel moment, in order. Missing means one photo. */
  photos?: string[];
  /** How to reach the file: a cut moment, a photo, or the film the moment came from. */
  path?: string;
  galleryUri?: string;
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
  /** A link that plays this moment in Cue, for the share button. */
  shareUrl?: string;
  /** Where the expand button sends the user. */
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  season?: number;
  episode?: number;
}

export interface ReelSlideProps {
  entry: ReelEntry;
  height: number;
  /** Only the slide on screen plays. */
  active: boolean;
  paused: boolean;
  onTogglePaused: () => void;
  onLike: (entry: ReelEntry) => void;
  /** Counts one more replay after the moment reached its end. */
  onRewatch: (entry: ReelEntry) => void;
  /** Opens the collections sheet so the moment can be bookmarked. */
  onOpenCollections: (entry: ReelEntry) => void;
  onOpenPlayer: (entry: ReelEntry) => void;
  /** Opens the full screen photo viewer at the current carousel photo. */
  onPeep: (entry: ReelEntry, photoIndex: number) => void;
  /** Opens the whole title from the button shown when the moment ends. */
  onWatchFull: (entry: ReelEntry) => void;
}
