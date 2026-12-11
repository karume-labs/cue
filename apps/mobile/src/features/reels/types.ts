// One moment in the reel: a highlight or a clip, flattened so the reel screen
// and its slide do not have to know which store the item came from.

export interface ReelEntry {
  id: string;
  kind: "highlight" | "clip";
  /** The show or film, e.g. "President Curtis". */
  title: string;
  /** The words the user typed when they saved the moment. */
  note?: string;
  categoryName?: string;
  /** "S01E02" or the date, shown small above the title. */
  label?: string;
  /** Start of the moment inside the file, in seconds. */
  start: number;
  /** End of the moment. Missing means "to the end of the file". */
  end?: number;
  liked: boolean;
  /** A still from inside the range, shown while the video loads. */
  poster?: string;
  /** How to reach the file: a cut clip, or the film the moment came from. */
  path?: string;
  galleryUri?: string;
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
  /** Where the expand button sends the user. */
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  season?: number;
  episode?: number;
}
