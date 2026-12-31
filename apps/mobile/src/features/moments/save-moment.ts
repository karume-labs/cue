import type { ReelEntry } from "@/features/reels/types";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { exportMoment } from "@/services/moments/moment-service";
import { type Moment, useMomentsStore } from "@/stores/moments-store";

// One moment flattened for the reel and for saving.
export const reelEntryFromMoment = (moment: Moment): ReelEntry => ({
  id: moment.id,
  title: moment.title,
  note: moment.note?.trim() || undefined,
  label: undefined,
  start: moment.path ? 0 : moment.startSeconds,
  end: moment.path ? undefined : moment.endSeconds,
  liked: Boolean(moment.liked),
  poster: moment.frameUri,
  kind: moment.kind,
  photos: moment.photos?.map((photo) => photo.path),
  path: moment.path || undefined,
  galleryUri: moment.galleryUri,
  mode: moment.mode,
  magnet: moment.magnet,
  hash: moment.hash,
  downloadId: moment.downloadId,
  fileIndex: moment.fileIndex,
  mediaType: moment.mediaType,
  tmdbId: moment.tmdbId,
  season: moment.season,
  episode: moment.episode,
});

/**
 * Saves the marked range of a moment as a short video. Finds the source first
 * (cut file, download, or the stream the moment came from), cuts the range and
 * stores the path on the moment. A stream started only for this save is stopped
 * again right after.
 */
export const saveMomentFile = async (
  entry: ReelEntry,
): Promise<{ path: string; galleryUri?: string }> => {
  if (entry.path) {
    return { path: entry.path, galleryUri: entry.galleryUri };
  }
  const endSeconds = entry.end ?? entry.start + 30;
  if (endSeconds <= entry.start) {
    throw new Error("The moment has no length to save.");
  }
  const sourceUri = await resolveReelEntryUri(entry);
  try {
    const result = await exportMoment({
      sourceUri,
      startSeconds: entry.start,
      endSeconds,
      title: entry.title,
    });
    useMomentsStore
      .getState()
      .setPath(entry.id, result.path, result.galleryUri);
    return result;
  } finally {
    stopReelStream(entry);
  }
};
