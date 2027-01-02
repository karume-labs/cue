import { useRef } from "react";
import { StyleSheet } from "react-native";
import Video from "react-native-video";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";

interface ReelVideoProps {
  state: ReturnType<typeof useReelSlideState>;
  uri: string;
}

// The video of one reel page. A replayed moment counts as one rewatch: after
// the end button replays it, or when a looping moment starts again on its own.
export const ReelVideo = ({ state, uri }: ReelVideoProps) => {
  const {
    active,
    duration,
    ended,
    entry,
    fullLabel,
    onRewatch,
    paused,
    rangeEnd,
    rangeStart,
    setDuration,
    setEnded,
    setPosition,
    videoRef,
  } = state;
  const loopedRef = useRef(false);
  return (
    <Video
      ref={videoRef}
      source={{ uri }}
      style={StyleSheet.absoluteFill}
      resizeMode="contain"
      paused={!active || paused || ended}
      progressUpdateInterval={250}
      onLoad={(data) => {
        setDuration(data.duration);
        videoRef.current?.seek(rangeStart);
      }}
      onProgress={(data) => {
        if (rangeEnd != null && data.currentTime >= rangeEnd) {
          if (fullLabel) {
            // The moment is done: hold the last frame for the button.
            setPosition(rangeEnd);
            setEnded(true);
          } else if (!loopedRef.current) {
            loopedRef.current = true;
            onRewatch(entry);
            videoRef.current?.seek(rangeStart);
          }
          return;
        }
        loopedRef.current = false;
        setPosition(data.currentTime);
      }}
      onEnd={() => {
        if (fullLabel) {
          setEnded(true);
          setPosition(rangeEnd ?? duration);
          return;
        }
        if (!loopedRef.current) {
          loopedRef.current = true;
          onRewatch(entry);
        }
        videoRef.current?.seek(rangeStart);
      }}
    />
  );
};
