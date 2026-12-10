import { useCallback, useEffect, useRef, useState } from "react";

/** Colour of a timed note: a plain remark, or a confirmation. */
export type NoticeTone = "info" | "success";

export interface Notice {
  text: string;
  tone: NoticeTone;
}

/**
 * A short message that clears itself: a cancelled picker, a folder that is now
 * set. Nothing here is an error, so none of it should stay on screen.
 */
export const useTimedNotice = (durationMs = 4000) => {
  const [notice, setNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNotice = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setNotice(null);
  }, []);

  const showNotice = useCallback(
    (text: string, tone: NoticeTone = "info") => {
      if (timer.current) clearTimeout(timer.current);
      setNotice({ text, tone });
      timer.current = setTimeout(() => {
        timer.current = null;
        setNotice(null);
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => clearNotice, [clearNotice]);

  return { notice, showNotice, clearNotice };
};
