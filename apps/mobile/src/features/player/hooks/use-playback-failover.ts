import { useEffect, useRef, useState } from "react";
import { markBadSource } from "@/features/media/services/pick-source/bad-sources";
import {
  findNextFailoverSource,
  hasNextFailoverSource,
} from "@/features/player/hooks/playback-failover-source";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";
import type { Movie } from "@/types/movie";

interface UsePlaybackFailoverOptions {
  route: PlayerRoute;
  movie: Movie | undefined;
  state: ReturnType<typeof usePlaybackState>;
  session: ReturnType<typeof usePlaybackSession>;
}
const normalize = (hash: string): string => hash.trim().toLowerCase();
export const usePlaybackFailover = ({
  route,
  movie,
  state,
  session,
}: UsePlaybackFailoverOptions) => {
  const failedRef = useRef<Set<string>>(new Set());
  const requestRef = useRef(0);
  const suppressCloseRef = useRef(false);
  const leavingRef = useRef(false);
  const [trying, setTrying] = useState(false);
  const [exhausted, setExhausted] = useState(false);

  const isStreamError =
    route.mode === "stream" &&
    Boolean(route.hash) &&
    state.playbackError?.sourceFailure === true;

  useEffect(() => {
    if (!isStreamError || !route.hash) return;
    failedRef.current.add(normalize(route.hash));
    markBadSource(route.hash);
    setExhausted(false);
  }, [isStreamError, route.hash]);

  const hasNext =
    movie != null && route.mode === "stream" && route.hash
      ? hasNextFailoverSource(
          movie,
          route.activeSeason,
          route.activeEpisodeNum,
          [...failedRef.current, route.hash],
        )
      : false;
  const canTryNext = hasNext && !exhausted;

  const tryNext = async () => {
    if (!movie || trying || route.mode !== "stream") return;
    const requestId = ++requestRef.current;
    setTrying(true);
    const current = route.hash ? normalize(route.hash) : null;
    const excluded = [...failedRef.current];
    if (current) {
      failedRef.current.add(current);
      if (!excluded.includes(current)) excluded.push(current);
    }
    const quality = useAppStore.getState().settings.preferredQuality ?? "720p";
    const next = await findNextFailoverSource(
      movie,
      route.activeSeason ?? null,
      route.activeEpisodeNum ?? null,
      quality,
      excluded,
    ).catch(() => undefined);
    if (requestRef.current !== requestId) return;
    if (!next) {
      setExhausted(true);
      setTrying(false);
      return;
    }
    const season = route.activeSeason;
    const episode = route.activeEpisodeNum;
    suppressCloseRef.current = true;
    route.setSwitchFileIndex(undefined);
    route.setSwitchTarget(null);
    route.setQueueIndex(0);
    state.setVideoSource(null);
    state.setIsPreparing(true);
    state.setIsBuffering(true);
    state.setEnded(false);
    state.setPlaybackError(null);
    router.setParams({
      magnet: encodeURIComponent(next.magnet),
      hash: next.hash,
      fileIndex: next.fileIndex != null ? String(next.fileIndex) : undefined,
      queue: undefined,
      ...(movie.mediaType === "tv" && season != null && episode != null
        ? { season: String(season), episode: String(episode) }
        : {}),
    });
    setTrying(false);
  };

  const chooseSource = () => {
    if (!movie) return;
    requestRef.current += 1;
    leavingRef.current = true;
    suppressCloseRef.current = true;
    setTrying(false);
    state.setPlaybackError(null);
    const extra: Record<string, string> = {};
    if (route.activeSeason != null) extra.season = String(route.activeSeason);
    if (route.activeEpisodeNum != null) {
      extra.episode = String(route.activeEpisodeNum);
    }
    session.leavePlayer({
      pathname: "/media/[type]/[id]/sources",
      params: {
        type: movie.mediaType,
        id: String(movie.tmdbId),
        mode: "stream",
        ...extra,
      },
    });
  };

  const close = () => {
    if (suppressCloseRef.current) {
      suppressCloseRef.current = false;
      return;
    }
    if (leavingRef.current) return;
    leavingRef.current = true;
    requestRef.current += 1;
    setTrying(false);
    state.setPlaybackError(null);
    session.handleBack();
  };

  return {
    isStreamError,
    canTryNext,
    exhausted,
    trying,
    tryNext,
    chooseSource,
    close,
  };
};
