import { createContext, useContext } from "react";
import type { SharedValue } from "react-native-reanimated";

export const MediaDetailScrollContext =
  createContext<SharedValue<number> | null>(null);

/** Current scroll offset of the title detail scroll view, as a shared value. */
export const useMediaDetailScroll = () => useContext(MediaDetailScrollContext);
