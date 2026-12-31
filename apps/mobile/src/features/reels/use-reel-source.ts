import { useEffect, useState } from "react";
import type { ReelEntry } from "@/features/reels/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { decodeParam } from "@/lib/route-params";
import { resolveDownloadFileUri } from "@/services/downloads/file-resolver";
import { StreamService } from "@/services/stream-service";

interface ReelSourceState {
  uri: string | null;
  error: string | null;
  loading: boolean;
}

// Finds the file behind a reel entry: the cut moment itself, a finished
// download, or the source the moment was saved from - which is what a moment
// with no file of its own plays. A moment saved before its source was stored
// cannot be played, and says so instead of showing black.
//
// Throws with a user-facing message when the source is gone, so the same
// resolver can be used by the reel and by "Save" in the Moments list.
export const resolveReelEntryUri = async (
  entry: Pick<
    ReelEntry,
    | "path"
    | "galleryUri"
    | "mode"
    | "magnet"
    | "hash"
    | "downloadId"
    | "fileIndex"
  >,
): Promise<string> => {
  if (entry.path) return `file://${entry.path}`;
  if (entry.galleryUri) return entry.galleryUri;

  if (entry.mode === "stream" && entry.hash) {
    const magnet = decodeParam(entry.magnet);
    if (!magnet) throw new Error("This moment has no source to play.");
    return entry.fileIndex != null
      ? await StreamService.startStreamingFile(
          magnet,
          entry.hash,
          entry.fileIndex,
        )
      : await StreamService.startStreaming(magnet, entry.hash);
  }

  if (entry.mode === "local" && entry.downloadId) {
    const download = useAppStore.getState().downloads[entry.downloadId];
    const uri = download
      ? ((await resolveDownloadFileUri(download)) ?? null)
      : null;
    if (!uri) throw new Error("This download is no longer on the device.");
    return uri;
  }

  throw new Error("This moment has no source to play.");
};

export const useReelSource = (entry: ReelEntry | null): ReelSourceState => {
  const [state, setState] = useState<ReelSourceState>({
    uri: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ uri: null, error: null, loading: true });
    if (!entry) return;

    void resolveReelEntryUri(entry)
      .then((uri) => {
        if (!cancelled) setState({ uri, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof Error && error.message
            ? error.message
            : "This moment could not be opened.";
        setState({ uri: null, error: message, loading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [entry]);

  return state;
};

/** Stops any stream this entry started, so leaving the reel frees the torrent. */
export const stopReelStream = (entry: Pick<ReelEntry, "mode" | "hash">) => {
  if (entry.mode === "stream" && entry.hash) {
    StreamService.stopStreaming(entry.hash).catch(() => {});
  }
};
