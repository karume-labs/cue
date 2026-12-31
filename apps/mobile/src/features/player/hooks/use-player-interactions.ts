import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState } from "react";
import type { OnPictureInPictureStatusChangedData } from "react-native-video";
import { setPlaybackActive } from "@/features/credits/activity";
import { useOpenReels } from "@/features/player/hooks/use-open-reels";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import { castSeek, castSetSubtitles } from "@/services/cast-service";

interface InteractionsArgs {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
}

export const usePlayerInteractions = ({ core, engines }: InteractionsArgs) => {
  const { route, state, setOrientationReady } = core;
  const { cast, subs, session } = engines;

  // Clear the orientation gate as soon as PiP starts. The PiP window must not
  // wait on the black screen.
  const handlePictureInPictureStatusChanged = useCallback(
    (data: OnPictureInPictureStatusChangedData) => {
      if (data.isActive) setOrientationReady(true);
      session.handlePiPStatusChanged(data);
    },
    [session.handlePiPStatusChanged, setOrientationReady],
  );
  const subtitleSheetRef = useRef<BottomSheetModal>(null);
  const castSheetRef = useRef<BottomSheetModal>(null);
  const momentSheetRef = useRef<BottomSheetModal>(null);
  // Taps and gestures off: the controls stay up so the lock can be released.
  const [locked, setLocked] = useState(false);
  // Any touch on the player takes the paused credit away at once.
  const [lastTouch, setLastTouch] = useState(0);
  useEffect(() => {
    setPlaybackActive(true);
    return () => setPlaybackActive(false);
  }, []);

  const openReels = useOpenReels({ route, session, state });
  // The first tip covers the picture. The film waits while it is up, so the
  // user does not have to rewind what played under the note.
  const [tipVisible, setTipVisible] = useState(false);

  // The cast receiver owns subtitle track selection while casting.
  const handleSelectSubtitleTrack = (id: string) => {
    if (cast.isCasting && cast.castClient) {
      if (id === "off") {
        castSetSubtitles(cast.castClient, []);
      } else if (id === "external") {
        // External subtitle already loaded via buildMediaRequest mediaTracks
      } else if (id.startsWith("embedded:")) {
        const index = Number(id.split(":")[1]);
        castSetSubtitles(cast.castClient, [index]);
      }
    }
    subs.handleSelectSubtitleTrack(id);
  };

  const handleSeek = (time: number) => {
    if (cast.isCasting && cast.castClient) {
      castSeek(cast.castClient, time);
    } else {
      state.videoRef.current?.seek(time);
    }
    state.currentTimeRef.current = time;
    state.setCurrentTime(time);
  };

  return {
    subtitleSheetRef,
    castSheetRef,
    momentSheetRef,
    locked,
    setLocked,
    lastTouch,
    setLastTouch,
    openReels,
    tipVisible,
    setTipVisible,
    handlePictureInPictureStatusChanged,
    handleSelectSubtitleTrack,
    handleSeek,
  };
};
