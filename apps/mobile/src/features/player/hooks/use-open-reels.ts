import { useCallback } from "react";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { useClipsStore } from "@/stores/clips-store";

interface UseOpenReelsArgs {
  route: PlayerRoute;
  session: ReturnType<typeof usePlaybackSession>;
  state: ReturnType<typeof usePlaybackState>;
}

// Reels view toggle: back to the reel the player came from, or the reel
// opened on a clip from this title (around the current moment if one fits).
export const useOpenReels = ({ route, session, state }: UseOpenReelsArgs) => {
  const savedClips = useClipsStore((store) => store.clips);

  return useCallback(() => {
    if (route.openedFromReel) {
      session.handleBack();
      return;
    }
    const at = state.currentTimeRef.current;
    const sameTitle = savedClips.filter(
      (clip) => clip.mediaId === route.mediaId,
    );
    const sameEpisode = sameTitle.filter(
      (clip) =>
        clip.season === route.activeSeason &&
        clip.episode === route.activeEpisodeNum,
    );
    const pool = sameEpisode.length > 0 ? sameEpisode : sameTitle;
    const match =
      pool.find((clip) => at >= clip.startSeconds && at <= clip.endSeconds) ??
      pool[0];
    session.leavePlayer({
      pathname: "/reel",
      params: match ? { start: match.id } : undefined,
    });
  }, [
    route.openedFromReel,
    route.mediaId,
    route.activeSeason,
    route.activeEpisodeNum,
    savedClips,
    session.handleBack,
    session.leavePlayer,
    state.currentTimeRef,
  ]);
};
