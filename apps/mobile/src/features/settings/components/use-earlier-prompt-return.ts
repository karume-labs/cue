import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";
import { useMarkPromptStore } from "@/features/media/mark-previous-prompt";
import { toast } from "@/features/shared/store/toast-store";
import { router } from "@/lib/navigation";

const RETURN_DELAY_MS = 1200;
const REVEAL_DELAY_MS = 350;

// When Settings opens from the Earlier episodes prompt, changing that setting
// announces the change, returns to the show, and shows the prompt again.
export const useEarlierPromptReturn = () => {
  const editingSettings = useMarkPromptStore((state) => state.editingSettings);
  const isFocused = useIsFocused();
  const activeInSettings = useRef(false);
  const returning = useRef(false);

  useEffect(() => {
    if (isFocused && editingSettings) {
      activeInSettings.current = true;
      return;
    }
    if (!isFocused && activeInSettings.current) {
      activeInSettings.current = false;
      if (!returning.current) {
        useMarkPromptStore.getState().resumeAfterSettings();
      }
      return;
    }
    if (!editingSettings) {
      activeInSettings.current = false;
      returning.current = false;
    }
  }, [isFocused, editingSettings]);

  const finishEarlierPrompt = () => {
    if (!useMarkPromptStore.getState().editingSettings) return;
    if (returning.current) return;
    returning.current = true;
    toast("Earlier episodes setting changed.", "success");
    setTimeout(() => {
      const pending = useMarkPromptStore.getState().pending;
      if (!pending) {
        useMarkPromptStore.getState().resumeAfterSettings();
        returning.current = false;
        return;
      }
      router.dismissTo({
        pathname: "/media/[type]/[id]",
        params: {
          type: pending.movie.mediaType,
          id: String(pending.movie.tmdbId),
        },
      });
      setTimeout(() => {
        useMarkPromptStore.getState().resumeAfterSettings();
        returning.current = false;
      }, REVEAL_DELAY_MS);
    }, RETURN_DELAY_MS);
  };

  return { editingSettings, finishEarlierPrompt };
};
