import { useEffect } from "react";
import type { PlayerCastOptions } from "@/features/player/hooks/player-cast-options";
import { usePlayerCastPart2 } from "@/features/player/hooks/use-use-player-cast-part-2";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { decodeParam } from "@/lib/route-params";
import {
  buildMediaRequest,
  resolveFileCastURL,
  resolveStreamCastURL,
} from "@/services/cast-service";
import { resolveDownloadFileUri } from "@/services/downloads/file-resolver";

export type { PlayerCastOptions } from "@/features/player/hooks/player-cast-options";

export const usePlayerCast = (options: PlayerCastOptions) => {
  const usePlayerCastPart2Result = usePlayerCastPart2(options);
  const { movie, mode, magnet } = usePlayerCastPart2Result;
  const { hash, fileIndex, isLocal } = usePlayerCastPart2Result;
  const { downloadId, savedCurrentTime, subtitleTracks } =
    usePlayerCastPart2Result;
  const { setIsPlaying, setPlaybackError, playbackRate } =
    usePlayerCastPart2Result;
  const { castDevice, castClient, castStreamPosition } =
    usePlayerCastPart2Result;
  const { isCasting, castVolume, setCastVolume } = usePlayerCastPart2Result;
  const { castMuted, setCastMuted, castLoadingRef } = usePlayerCastPart2Result;
  const { wasCastingRef } = usePlayerCastPart2Result;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    if (!isCasting || !castClient || !movie || castLoadingRef.current) return;
    castLoadingRef.current = true;
    let cancelled = false;

    const loadCastMedia = async () => {
      try {
        let url: string;
        let contentType: string | undefined;

        if (mode === "stream" && magnet && hash) {
          const source = await resolveStreamCastURL(
            decodeParam(magnet) ?? magnet,
            hash,
            fileIndex,
          );
          url = source.url;
          contentType = source.contentType;
        } else if (isLocal && downloadId) {
          const download = useAppStore.getState().downloads[downloadId];
          if (!download?.localVideoPath) {
            castLoadingRef.current = false;
            setPlaybackError({
              title: "Cast unavailable",
              message: "Could not locate the downloaded file for casting.",
            });
            return;
          }
          const fileUri = await resolveDownloadFileUri(download);
          if (!fileUri) {
            castLoadingRef.current = false;
            setPlaybackError({
              title: "Cast unavailable",
              message: "Could not access the downloaded file.",
            });
            return;
          }
          const source = resolveFileCastURL(fileUri.replace("file://", ""));
          url = source.url;
          contentType = source.contentType;
        } else {
          return;
        }

        if (cancelled) return;

        // Stop local video playback - the TV is now the display
        setIsPlaying(false);

        const subtitleTrackOptions = subtitleTracks.filter(
          (t) => t.id !== "off",
        );

        const request = buildMediaRequest({
          movie,
          url,
          contentType,
          subtitleTracks: subtitleTrackOptions,
          startTime: savedCurrentTime,
        });

        await castClient.loadMedia(request);

        // Apply persisted playback rate
        if (playbackRate !== 1) {
          await castClient.setPlaybackRate(playbackRate);
        }
      } catch (error) {
        console.error("Failed to load cast media:", error);
        // A failed load must be retryable: a second tap on the cast button
        // would otherwise do nothing for the rest of the session.
        castLoadingRef.current = false;
        if (!cancelled) {
          setPlaybackError({
            title: "Cast failed",
            message:
              error instanceof Error
                ? error.message
                : "Could not start casting. Try again.",
          });
        }
      }
    };

    loadCastMedia();

    return () => {
      cancelled = true;
    };
  }, [
    isCasting,
    castClient,
    movie,
    mode,
    magnet,
    hash,
    fileIndex,
    isLocal,
    downloadId,
    savedCurrentTime,
    playbackRate,
    subtitleTracks, // Stop local video playback - the TV is now the display
    setIsPlaying,
    setPlaybackError,
  ]);
  return {
    isCasting,
    castDevice,
    castClient,
    castStreamPosition,
    castVolume,
    setCastVolume,
    castMuted,
    setCastMuted,
    wasCastingRef,
  };
};

export type PlayerCastState = ReturnType<typeof usePlayerCast>;
