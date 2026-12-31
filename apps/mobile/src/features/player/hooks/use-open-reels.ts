import { useCallback } from "react";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { useMomentsStore } from "@/stores/moments-store";

interface UseOpenReelsArgs {
  route: PlayerRoute;
  session: ReturnType<typeof usePlaybackSession>;
  state: ReturnType<typeof usePlaybackState>;
}

// Reels view toggle: back to the reel the player came from, or the reel
// opened on a moment from this title (around the current moment if one fits).
export const useOpenReels = ({ route, session, state }: UseOpenReelsArgs) => {
  const savedMoments = useMomentsStore((store) => store.moments);

  return useCallback(() => {
    if (route.openedFromReel) {
      session.handleBack();
      return;
    }
    const at = state.currentTimeRef.current;
    const sameTitle = savedMoments.filter(
      (moment) => moment.mediaId === route.mediaId,
    );
    const sameEpisode = sameTitle.filter(
      (moment) =>
        moment.season === route.activeSeason &&
        moment.episode === route.activeEpisodeNum,
    );
    const pool = sameEpisode.length > 0 ? sameEpisode : sameTitle;
    const match =
      pool.find(
        (moment) => at >= moment.startSeconds && at <= moment.endSeconds,
      ) ?? pool[0];
    session.leavePlayer({
      pathname: "/reel",
      params: match ? { start: match.id } : undefined,
    });
  }, [
    route.openedFromReel,
    route.mediaId,
    route.activeSeason,
    route.activeEpisodeNum,
    savedMoments,
    session.handleBack,
    session.leavePlayer,
    state.currentTimeRef,
  ]);
};
