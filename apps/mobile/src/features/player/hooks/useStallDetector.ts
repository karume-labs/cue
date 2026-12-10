import { useEffect, useRef, useState } from "react";

// Watches the playback clock. When it stops moving while the player thinks it
// is playing, the stream is stalled: show the buffering overlay and a hint
// instead of a stuck picture (E1).
const STALL_MS = 4_000;

export const useStallDetector = (options: {
  playing: boolean;
  isBuffering: boolean;
  currentTime: number;
}): boolean => {
  const { playing, isBuffering, currentTime } = options;
  const lastTime = useRef(currentTime);
  const lastChange = useRef(Date.now());
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    if (currentTime !== lastTime.current) {
      lastTime.current = currentTime;
      lastChange.current = Date.now();
      setStalled(false);
    }
  }, [currentTime]);

  useEffect(() => {
    if (!playing || isBuffering) {
      setStalled(false);
      return;
    }
    const timer = setInterval(() => {
      setStalled(Date.now() - lastChange.current > STALL_MS);
    }, 1_000);
    return () => clearInterval(timer);
  }, [playing, isBuffering]);

  return stalled;
};
