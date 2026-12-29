import { useEffect } from "react";
import { markBadSource } from "@/features/media/services/pick-source/bad-sources";
import {
  hasNoPeersForSource,
  isDeadTorrentMessage,
  NO_PEER_MESSAGE,
  playbackErrorMessage,
} from "@/features/player/hooks/playback-source-error";
import type { PlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { decodeParam } from "@/lib/route-params";
import { resolveDownloadFileUri } from "@/services/downloads/file-resolver";
import { StreamService } from "@/services/stream-service";
import type { Movie } from "@/types/movie";

interface UsePlaybackSourceOptions {
  route: PlayerRoute;
  state: PlaybackState;
  movie: Movie | undefined;
}

// Resolves the video source and keeps loading and errors in one place.
export const usePlaybackSource = ({
  route,
  state,
  movie,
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
    // Wait for the title so a tapped 0-seed source fails before streaming.
    if (mode === "stream" && hash && !movie) return;
    let cancelled = false;
    const fail = (message: string) => {
      if (!cancelled) {
        setPlaybackError({
          title: "Playback unavailable",
          message,
          sourceFailure: mode === "stream",
        });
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
            fail("This source has no file to play.");
            return;
          }
          if (!cancelled) setVideoSource(directUrl);
          return;
        }

        if (mode === "stream" && hash) {
          const magnetUri = decodeParam(magnet);
          if (!magnetUri) {
            fail("No torrent source was provided for this title.");
            return;
          }
          if (hasNoPeersForSource(movie, hash)) {
            markBadSource(hash);
            fail(NO_PEER_MESSAGE);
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
            fail("This download is no longer on the device.");
            return;
          }
          const uri = await resolveDownloadFileUri(download);
          if (!cancelled) {
            if (uri) {
              setVideoSource(uri);
            } else {
              fail("The video file could not be located on this device.");
            }
          }
          return;
        }

        fail("Could not start playback. Please try again.");
      } catch (error) {
        console.error("Failed to prepare video source:", error);
        const message = playbackErrorMessage(error);
        if (mode === "stream" && hash && isDeadTorrentMessage(message)) {
          markBadSource(hash);
        }
        fail(message);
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
    movie,
    setIsPreparing,
    setPlaybackError,
    setVideoSource,
  ]);

  // Keep the torrent on an episode switch; stop it only when leaving.
  useEffect(() => {
    if (mode !== "stream" || !hash) return;
    return () => {
      StreamService.stopStreaming(hash).catch(() => {});
    };
  }, [mode, hash]);
};
