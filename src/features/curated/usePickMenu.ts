import { useCallback } from "react";
import { Alert } from "react-native";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { pickKey } from "./blend";

// Long-press menu for a curated card. "Not interested" hides the pick and
// offers an immediate undo in the same dialog.
export const usePickMenu = () => {
  const hidePick = useAppStore((state) => state.hidePick);
  const unhidePick = useAppStore((state) => state.unhidePick);

  return useCallback(
    (title: string, type: string, tmdbId: number) => {
      const key = pickKey({ type, tmdbId });
      console.info(`[curated] menu open ${key}`);
      Alert.alert(title, "This title is a Cue pick.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Not interested",
          style: "destructive",
          onPress: () => {
            hidePick(key);
            console.info(`[curated] hidden ${key}`);
            Alert.alert("Hidden", `${title} will not be shown as a pick.`, [
              {
                text: "Undo",
                onPress: () => {
                  unhidePick(key);
                  console.info(`[curated] unhidden ${key}`);
                },
              },
              { text: "OK" },
            ]);
          },
        },
      ]);
    },
    [hidePick, unhidePick],
  );
};
