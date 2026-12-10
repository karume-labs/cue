import { router } from "expo-router";
import MediaRow from "@/components/core/MediaRow";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { useCuesRow } from "../useCues";

// The Cues shelf on Home. "See all" opens the Cues screen. When Cues are off
// in Settings, the shelf stays hidden.
export const CuesSection = () => {
  const level = useAppStore((state) => state.settings.cuesLevel ?? "standard");
  const { movies, cues } = useCuesRow(10);

  if (level === "off" || movies.length === 0) return null;

  return (
    <MediaRow
      title="Cues"
      movies={movies}
      cueIds={cues}
      onSeeAll={() => router.push("/cues")}
    />
  );
};
