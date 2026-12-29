import { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import { usePlayerCast } from "@/features/player/hooks/use-player-cast";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import { useSeekGestures } from "@/features/player/hooks/use-seek-gestures";
import { useSubtitleSession } from "@/features/player/hooks/use-subtitle-session";
import { useUpNext } from "@/features/player/hooks/use-up-next";

export const usePlayerEngines = (core: ReturnType<typeof usePlayerCore>) => {
  const { route, media, state, controls } = core;

  const subs = useSubtitleSession({
    isLocal: route.isLocal,
    downloadId: route.downloadId,
    imdbId: media.movie?.imdb_id,
    tmdbId: media.movie?.tmdbId ?? (Number(route.tmdbId) || undefined),
    mediaType: route.mediaType,
    season: route.activeSeason,
    episode: route.activeEpisodeNum,
    ended: state.ended,
    setIsPlaying: state.setIsPlaying,
    interactControls: controls.interactControls,
  });
  const cast = usePlayerCast({
    movie: media.movie,
    mode: route.mode,
    magnet: route.magnet,
    hash: route.hash,
    // The TV must get the same episode the phone plays out of a pack.
    fileIndex: route.activeFileIndex,
    isLocal: route.isLocal,
    downloadId: route.downloadId,
    savedCurrentTime: route.savedCurrentTime,
    subtitleTracks: subs.subtitleTracks,
    state,
  });
  // The Cast button shows only when the media can reach a TV: a stream the
  // daemon can serve, or a file on this phone it can serve over the network.
  const canCast = route.isLocal
    ? Boolean(route.downloadId)
    : route.mode === "stream" && Boolean(route.magnet && route.hash);
  const seeks = useSeekGestures({
    duration: state.duration,
    currentTime: state.currentTime,
    isCasting: cast.isCasting,
    castClient: cast.castClient,
    state,
  });
  // Earlier episodes are marked by the prompt before the player opens, not
  // here: the user chooses that in the bottom sheet, or Settings decides.
  const upNext = useUpNext({
    mediaType: route.mediaType,
    movie: media.movie,
    seasonEpisodes: media.seasonEpisodes,
    activeEpisodeNum: route.activeEpisodeNum,
    isLocal: route.isLocal,
    hash: route.hash,
    magnet: route.magnet,
    ended: state.ended,
    setSwitchTarget: route.setSwitchTarget,
    setSwitchFileIndex: route.setSwitchFileIndex,
    setIsSwitchLoading: route.setIsSwitchLoading,
    setResumeMode: state.setResumeMode,
    setShowControls: controls.setShowControls,
    interactControls: controls.interactControls,
    state,
  });
  const session = usePlaybackSession({
    route,
    movie: media.movie,
    state,
    cast,
    setShowControls: controls.setShowControls,
    interactControls: controls.interactControls,
    setUpNextDismissed: upNext.setUpNextDismissed,
    setEmbeddedTracks: subs.setEmbeddedTracks,
  });

  return { subs, cast, canCast, seeks, upNext, session };
};
