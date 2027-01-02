import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { settingsFocusQuery } from "@/features/settings/settings-links";

const SCROLL_GAP = 12;
const REVEAL_DELAY_MS = 250;

// Settings can be opened with ?focus=... . The TMDB row scrolls into view and
// flashes; every other focus filters the list to that setting.
export const useSettingsReveal = (setQuery: (text: string) => void) => {
  const params = useLocalSearchParams<{ focus?: string; flash?: string }>();
  const focus = typeof params.focus === "string" ? params.focus : "";
  const requestKey = `${focus}:${params.flash ?? ""}`;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const yRef = useRef(0);
  const pendingRef = useRef(false);
  const [flashKey, setFlashKey] = useState(0);

  const show = useCallback(() => {
    const y = yRef.current;
    if (y <= 0) {
      pendingRef.current = true;
      return;
    }
    pendingRef.current = false;
    scrollRef.current?.scrollTo({
      y: Math.max(0, y - SCROLL_GAP),
      animated: true,
    });
    setFlashKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!requestKey || !focus) return;
    if (focus !== "tmdb-key") {
      const query = settingsFocusQuery(focus);
      if (query) setQuery(query);
      return;
    }
    setQuery("");
    const timer = setTimeout(show, REVEAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [focus, requestKey, setQuery, show]);

  const onTmdbKeyLayout = useCallback((y: number) => {
    yRef.current = y;
    if (!pendingRef.current) return;
    pendingRef.current = false;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - SCROLL_GAP),
        animated: true,
      });
      setFlashKey((value) => value + 1);
    });
  }, []);

  const onTmdbKeyFlashEnd = useCallback(() => setFlashKey(0), []);

  return {
    flashKey,
    onTmdbKeyFlashEnd,
    onTmdbKeyLayout,
    scrollRef,
  };
};
