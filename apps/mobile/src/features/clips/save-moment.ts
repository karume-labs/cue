import type { ReelEntry } from "@/features/reels/types";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { exportClip } from "@/services/clips/clip-service";
import { type Clip, useClipsStore } from "@/stores/clips-store";

// One moment flattened for the reel and for saving.
export const reelEntryFromClip = (clip: Clip): ReelEntry => ({
  id: clip.id,
  title: clip.title,
  note: clip.note?.trim() || undefined,
  label: undefined,
  start: clip.path ? 0 : clip.startSeconds,
  end: clip.path ? undefined : clip.endSeconds,
  liked: Boolean(clip.liked),
  poster: clip.frameUri,
  kind: clip.kind,
  path: clip.path || undefined,
  galleryUri: clip.galleryUri,
  mode: clip.mode,
  magnet: clip.magnet,
  hash: clip.hash,
  downloadId: clip.downloadId,
  fileIndex: clip.fileIndex,
  mediaType: clip.mediaType,
  tmdbId: clip.tmdbId,
  season: clip.season,
  episode: clip.episode,
});

/**
 * Saves the marked range of a moment as a short video. Finds the source first
 * (cut file, download, or the stream the moment came from), cuts the range and
 * stores the path on the clip. A stream started only for this save is stopped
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
    throw new Error("The clip has no length to save.");
  }
  const sourceUri = await resolveReelEntryUri(entry);
  try {
    const result = await exportClip({
      sourceUri,
      startSeconds: entry.start,
      endSeconds,
      title: entry.title,
    });
    useClipsStore.getState().setPath(entry.id, result.path, result.galleryUri);
    return result;
  } finally {
    stopReelStream(entry);
  }
};
