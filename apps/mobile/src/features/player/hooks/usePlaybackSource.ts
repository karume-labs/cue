import { useEffect } from "react";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { decodeParam } from "@/lib/routeParams";
import { resolveDownloadFileUri } from "@/services/downloads/fileResolver";
import { StreamService } from "@/services/StreamService";
import type { PlaybackState } from "./usePlaybackState";
import type { PlayerRoute } from "./usePlayerRoute";

interface UsePlaybackSourceOptions {
  route: PlayerRoute;
  state: PlaybackState;
}

// Resolves the video source: a live stream URL, a completed local download,
// or an error dialog - never a silent demo video. Tied to PlaybackState setters
// so the loading/error state stays in the same place that owns the ref.
export const usePlaybackSource = ({
  route,
  state,
}: UsePlaybackSourceOptions) => {
  const {
    mode,
    magnet,
    hash,
    activeFileIndex,
    downloadId,
    isDirect,
    directUrl,
  } = route;
  const { setVideoSource, setIsPreparing, setPlaybackError } = state;

  useEffect(() => {
    let cancelled = false;

    const fail = (title: string, message: string) => {
      if (!cancelled) {
        setPlaybackError({ title, message });
        setIsPreparing(false);
      }
    };

    const resolveSource = async () => {
      // A new source replaces whatever the last one said: an old failure must
      // not sit over a video that now plays fine (for example when the player
      // stays open and only the link changes).
      setPlaybackError(null);
      try {
        // A URL the user brought: their own file, or a file picked from their
        // own server. Nothing is resolved: the player gets the link itself.
        if (isDirect) {
          if (!directUrl) {
            fail("Playback unavailable", "This source has no file to play.");
            return;
          }
          if (!cancelled) setVideoSource(directUrl);
          return;
        }

        if (mode === "stream" && hash) {
          const magnetUri = decodeParam(magnet);
          if (!magnetUri) {
            fail(
              "Playback unavailable",
              "No torrent source was provided for this title.",
            );
            return;
          }
          const url =
            activeFileIndex != null
              ? await StreamService.startStreamingFile(
                  magnetUri,
                  hash,
                  activeFileIndex,
                )
              : await StreamService.startStreaming(magnetUri, hash);
          if (!cancelled) setVideoSource(url);
          return;
        }

        if (mode === "local" && downloadId) {
          const download = useAppStore.getState().downloads[downloadId];
          if (!download) {
            fail(
              "Playback unavailable",
              "This download is no longer on the device.",
            );
            return;
          }
          const uri = await resolveDownloadFileUri(download);
          if (!cancelled) {
            if (uri) {
              setVideoSource(uri);
            } else {
              fail(
                "Playback unavailable",
                "The video file could not be located on this device.",
              );
            }
          }
          return;
        }

        fail(
          "Playback unavailable",
          "Could not start playback. Please try again.",
        );
      } catch (error) {
        console.error("Failed to prepare video source:", error);
        fail(
          "Playback unavailable",
          error instanceof Error
            ? error.message
            : "Could not start playback. Please try again.",
        );
      } finally {
        if (!cancelled) setIsPreparing(false);
      }
    };

    resolveSource();

    return () => {
      cancelled = true;
    };
  }, [
    mode,
    magnet,
    hash,
    activeFileIndex,
    downloadId,
    isDirect,
    directUrl,
    setIsPreparing,
    setPlaybackError,
    setVideoSource,
  ]);

  // Stop the torrent only when the player leaves this torrent (hash or mode
  // change, or screen unmount). Switching to another episode of the same pack
  // keeps it running: stopping it deleted the data and killed the new stream
  // that had just started, which left the next episode on a black screen.
  useEffect(() => {
    if (mode !== "stream" || !hash) return;
    return () => {
      StreamService.stopStreaming(hash).catch(() => {});
    };
  }, [mode, hash]);
};
