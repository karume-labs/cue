import { useCallback } from "react";
import { Alert } from "react-native";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { cueKey } from "./blend";

// Long-press menu for a Cue card. "Not interested" hides the Cue and offers an
// immediate undo in the same dialog.
export const useCueMenu = () => {
  const hideCue = useAppStore((state) => state.hideCue);
  const unhideCue = useAppStore((state) => state.unhideCue);

  return useCallback(
    (title: string, type: string, tmdbId: number) => {
      const key = cueKey({ type, tmdbId });
      console.info(`[cues] menu open ${key}`);
      Alert.alert(title, "This title is a Cue.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Not interested",
          style: "destructive",
          onPress: () => {
            hideCue(key);
            console.info(`[cues] hidden ${key}`);
            Alert.alert("Hidden", `${title} will not be shown as a Cue.`, [
              {
                text: "Undo",
                onPress: () => {
                  unhideCue(key);
                  console.info(`[cues] unhidden ${key}`);
                },
              },
              { text: "OK" },
            ]);
          },
        },
      ]);
    },
    [hideCue, unhideCue],
  );
};
