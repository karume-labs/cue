import { useEffect, useRef } from "react";
import type { UpNextOptions } from "@/features/player/hooks/up-next-options";
import { useUpNextPart2 } from "@/features/player/hooks/use-use-up-next-part-2";

export type { UpNextOptions } from "@/features/player/hooks/up-next-options";

// The card takes over the last seconds of an episode, so the viewer has seen
// it coming before the episode ends: the countdown on the card is the video's
// own remaining time, and the end of the episode drops straight into the next
// one instead of into a post-roll wait.
const UP_NEXT_LEAD_SECONDS = 5;

// "Up Next" for shows: the following episode of the active season, announced
// over the end of the current one and started the moment it finishes, plus
// in-place episode switching (local download wins, then the active pack, then
// a fresh auto-picked source).
export const useUpNext = (options: UpNextOptions) => {
  const useUpNextPart2Result = useUpNextPart2(options);
  const { ended, duration, currentTime } = useUpNextPart2Result;
  const { upNextDismissed, setUpNextDismissed, nextEpisode } =
    useUpNextPart2Result;
  const { warmSwitchTarget, switchToEpisode } = useUpNextPart2Result;
  const nextEpisodeRef = useRef<() => void>(() => {});
  nextEpisodeRef.current = () => {
    if (!nextEpisode) return;
    switchToEpisode(nextEpisode.seasonNumber, nextEpisode.episodeNumber, {
      auto: true,
    });
  };

  // The card belongs to the last seconds of the episode. It appears before the
  // end, counts down with the video's own remaining time, and the moment the
  // episode ends the next one starts: no second clock that can fall behind the
  // video, and no post-roll wait after it.
  const remainingSeconds = duration > 0 ? duration - currentTime : 0;
  const nearEnd = duration > 0 && remainingSeconds <= UP_NEXT_LEAD_SECONDS;
  const upNextVisible =
    Boolean(nextEpisode) && !upNextDismissed && (ended || nearEnd);
  const upNextCountdown = upNextVisible
    ? Math.max(1, Math.ceil(remainingSeconds))
    : null;

  // One auto-play attempt per episode: a re-render while the episode is still
  // ending must not start the switch twice.
  const autoSwitchedRef = useRef(false);
  useEffect(() => {
    if (!upNextVisible || !nextEpisode) {
      autoSwitchedRef.current = false;
      return;
    }
    // Probe the pack now, while there are still seconds left, so the switch at
    // the end does not wait for the file listing.
    warmSwitchTarget(nextEpisode.seasonNumber, nextEpisode.episodeNumber);
    if (ended && !autoSwitchedRef.current) {
      autoSwitchedRef.current = true;
      nextEpisodeRef.current?.();
    }
  }, [upNextVisible, ended, nextEpisode, warmSwitchTarget]);
  return {
    nextEpisode,
    upNextVisible,
    upNextCountdown,
    setUpNextDismissed,
    switchToEpisode,
  };
};
