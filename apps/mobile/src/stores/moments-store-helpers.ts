export interface MomentPhoto {
  /** Photo file inside the app's files folder. */
  path: string;
  galleryUri?: string;
  /** Moment in the video the screenshot came from, in seconds. */
  frameSeconds?: number;
}

export interface Moment {
  id: string;
  /** The media this moment came from, so the seek bar can find it by id. */
  mediaId: string;
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  title: string;
  season?: number;
  episode?: number;
  startSeconds: number;
  endSeconds: number;
  /**
   * The cut video. Empty in two different cases: the moment was saved
   * without asking for a file, or the cut ran and failed. `exported` tells
   * them apart.
   */
  path: string;
  /** Set when a video file was asked for: an empty path then means it failed. */
  exported?: boolean;
  /** "photo" for a saved frame; older moments have no kind and are videos. */
  kind?: "video" | "photo";
  /** Every photo of a carousel moment, in order. Missing means one photo. */
  photos?: MomentPhoto[];
  /** "shared" for a moment added from someone else's link. Missing means mine. */
  origin?: "mine" | "shared";
  galleryUri?: string;
  /** A still picked from inside the moment, for the card. */
  frameUri?: string;
  frameAt?: number;
  createdAt: string;
  /** What the user wrote about the moment, if anything. */
  note?: string;
  /** Category id, or missing when the moment has none. */
  categoryId?: string;
  /** Set when the moment is liked, so the reel can show only liked moments. */
  liked?: boolean;
  likedAt?: string;
  /** How many times the moment was played again after it reached its end. */
  rewatchCount?: number;
  /**
   * Enough of the player route to play the moment from its source, which is
   * what a moment without a file of its own falls back to.
   */
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
}

export interface MomentsState {
  moments: Moment[];
  addMoment: (moment: Omit<Moment, "id" | "createdAt">) => Moment;
  removeMoment: (id: string) => void;
  setFrame: (id: string, frameUri: string, frameAt: number) => void;
  /** Fills in the file path once the cut finishes. */
  setPath: (id: string, path: string, galleryUri?: string) => void;
  setCategory: (id: string, categoryId?: string) => void;
  setLiked: (id: string, liked: boolean) => void;
  /** Counts one more replay after the moment reached its end. */
  incrementRewatch: (id: string) => void;
  /** Changes the marked range or note without cutting a new file. */
  updateMoment: (
    id: string,
    patch: Partial<Pick<Moment, "startSeconds" | "endSeconds" | "note">>,
  ) => void;
}
