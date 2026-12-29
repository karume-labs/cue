import { RefreshCw, Sliders, Sparkles } from "lucide-react-native";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCuesRow } from "@/features/cues/use-cues";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useResponsive } from "@/lib/responsive";

export const HOW_IT_WORKS = [
  {
    icon: Sparkles,
    title: "Picked by hand",
    body: "No machine guess. These are titles I stand behind.",
  },
  {
    icon: RefreshCw,
    title: "The shelf grows",
    body: "I add titles over time. A new list arrives on its own.",
  },
  {
    icon: Sliders,
    title: "You stay in control",
    body: "Change how often Cues appear, or turn them off, in Settings.",
  },
];

export const useCuesScreenState = () => {
  const { columns } = useResponsive();
  const { width } = useWindowDimensions();
  const cellStyle = { width: `${100 / columns}%` } as const;
  // The grid sits in a -mx-2 row under the 20 dp side padding, so the row is
  // 24 dp narrower than the window. Each cell adds p-2 around a 2:3 poster.
  const rowWidth = width - 24;
  const cellHeight = Math.round((rowWidth / columns - 16) * 1.5);
  const insets = useSafeAreaInsets();
  const { movies, cues, isLoading } = useCuesRow(120);
  const level = useAppStore((state) => state.settings.cuesLevel ?? "standard");
  const isOff = level === "off";
  return {
    cellHeight,
    cellStyle,
    columns,
    cues,
    insets,
    isLoading,
    isOff,
    movies,
  };
};
