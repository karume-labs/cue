import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A short, neutral message that clears itself. Used for a cancelled picker:
 * nothing went wrong, so it is not an error and must not stay on screen.
 */
export const useTimedNotice = (durationMs = 4000) => {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNotice = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setNotice(null);
  }, []);

  const showNotice = useCallback(
    (text: string) => {
      if (timer.current) clearTimeout(timer.current);
      setNotice(text);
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
