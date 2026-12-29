export interface Clip {
  id: string;
  /** The media this clip came from, so the seek bar can find it by id. */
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
  /** "photo" for a saved frame; older clips have no kind and are videos. */
  kind?: "video" | "photo";
  /** "shared" for a clip added from someone else's link. Missing means mine. */
  origin?: "mine" | "shared";
  galleryUri?: string;
  /** A still picked from inside the clip, for the card. */
  frameUri?: string;
  frameAt?: number;
  createdAt: string;
  /** What the user wrote about the moment, if anything. */
  note?: string;
  /** Category id, or missing when the clip has none. */
  categoryId?: string;
  /** Set when the clip is liked, so the reel can show only liked clips. */
  liked?: boolean;
  likedAt?: string;
  /**
   * Enough of the player route to play the moment from its source, which is
   * what a clip without a file of its own falls back to.
   */
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
}

export interface ClipsState {
  clips: Clip[];
  addClip: (clip: Omit<Clip, "id" | "createdAt">) => Clip;
  removeClip: (id: string) => void;
  setFrame: (id: string, frameUri: string, frameAt: number) => void;
  /** Fills in the file path once the cut finishes. */
  setPath: (id: string, path: string, galleryUri?: string) => void;
  setCategory: (id: string, categoryId?: string) => void;
  setLiked: (id: string, liked: boolean) => void;
  /** Changes the marked range or note without cutting a new file. */
  updateClip: (
    id: string,
    patch: Partial<Pick<Clip, "startSeconds" | "endSeconds" | "note">>,
  ) => void;
}
