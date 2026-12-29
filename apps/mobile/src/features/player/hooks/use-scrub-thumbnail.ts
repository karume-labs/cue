import { useEffect, useRef, useState } from "react";
import { thumbnailAt } from "@/services/media/thumbnails";

interface UseScrubThumbnailArgs {
  scrubbing: boolean;
  scrubTime: number;
  thumbnailSource?: string | null;
}

// A still of the frame under the finger. The scrub preview asks for its
// frame at once (no wait), and the newest request wins: an older answer that
// comes in late is dropped. Until the frame arrives the preview box shows a
// skeleton, so the user knows a preview is on the way.
export const useScrubThumbnail = ({
  scrubbing,
  scrubTime,
  thumbnailSource,
}: UseScrubThumbnailArgs) => {
  const [thumb, setThumb] = useState<string | null>(null);
  const [thumbLoading, setThumbLoading] = useState(false);
  const thumbRequestRef = useRef(0);

  useEffect(() => {
    if (!scrubbing) {
      thumbRequestRef.current += 1;
      setThumb(null);
      setThumbLoading(false);
      return;
    }
    const requestId = ++thumbRequestRef.current;
    let alive = true;
    setThumb(null);
    setThumbLoading(true);
    thumbnailAt({
      sourceUri: thumbnailSource,
      seconds: scrubTime,
    })
      .then((uri) => {
        if (!alive || requestId !== thumbRequestRef.current) return;
        setThumb(uri);
        setThumbLoading(false);
      })
      .catch(() => {
        if (!alive || requestId !== thumbRequestRef.current) return;
        setThumbLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [scrubbing, scrubTime, thumbnailSource]);

  return { thumb, thumbLoading };
};
