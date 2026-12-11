import { useEffect, useState } from "react";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { decodeParam } from "@/lib/routeParams";
import { resolveDownloadFileUri } from "@/services/downloads/fileResolver";
import { StreamService } from "@/services/StreamService";
import type { ReelEntry } from "./types";

interface ReelSourceState {
  uri: string | null;
  error: string | null;
  loading: boolean;
}

// Finds the file behind a reel entry: the cut clip itself, a finished
// download, or the stream the moment was saved from. A moment saved before its
// source was stored cannot be played, and says so instead of showing black.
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

    const resolve = async () => {
      try {
        if (entry.kind === "clip") {
          if (entry.path) {
            if (!cancelled) {
              setState({
                uri: `file://${entry.path}`,
                error: null,
                loading: false,
              });
            }
            return;
          }
          if (entry.galleryUri) {
            if (!cancelled) {
              setState({
                uri: entry.galleryUri,
                error: null,
                loading: false,
              });
            }
            return;
          }
          if (!cancelled) {
            setState({
              uri: null,
              error: "The file for this clip is gone.",
              loading: false,
            });
          }
          return;
        }

        if (entry.mode === "stream" && entry.hash) {
          const magnet = decodeParam(entry.magnet);
          if (!magnet) {
            if (!cancelled) {
              setState({
                uri: null,
                error: "This moment has no source to play.",
                loading: false,
              });
            }
            return;
          }
          const url =
            entry.fileIndex != null
              ? await StreamService.startStreamingFile(
                  magnet,
                  entry.hash,
                  entry.fileIndex,
                )
              : await StreamService.startStreaming(magnet, entry.hash);
          if (!cancelled) {
            setState({ uri: url, error: null, loading: false });
          }
          return;
        }

        if (entry.mode === "local" && entry.downloadId) {
          const download = useAppStore.getState().downloads[entry.downloadId];
          const uri = download
            ? ((await resolveDownloadFileUri(download)) ?? null)
            : null;
          if (!cancelled) {
            setState({
              uri,
              error: uri ? null : "This download is no longer on the device.",
              loading: false,
            });
          }
          return;
        }

        if (!cancelled) {
          setState({
            uri: null,
            error: "This moment has no source to play.",
            loading: false,
          });
        }
      } catch (error) {
        console.warn("Failed to open a moment in the reel", error);
        if (!cancelled) {
          setState({
            uri: null,
            error: "This moment could not be opened.",
            loading: false,
          });
        }
      }
    };

    void resolve();

    return () => {
      cancelled = true;
    };
  }, [entry]);

  return state;
};

/** Stops any stream this entry started, so leaving the reel frees the torrent. */
export const stopReelStream = (
  entry: Pick<ReelEntry, "kind" | "mode" | "hash">,
) => {
  if (entry.kind === "highlight" && entry.mode === "stream" && entry.hash) {
    StreamService.stopStreaming(entry.hash).catch(() => {});
  }
};
