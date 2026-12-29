import { MediaRow } from "@/components/core/MediaRow";
import { useCuesRow } from "@/features/cues/use-cues";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";

// The one Cues shelf: used on Home and in Library. "See all" opens the Cues
// screen. When Cues are off in Settings, the shelf stays hidden. Both places
// use this component, so the level check and the link live in one place.
export const CuesSection = () => {
  const level = useAppStore((state) => state.settings.cuesLevel ?? "standard");
  const { movies, cues, isLoading } = useCuesRow(10);

  if (level === "off") return null;

  // While the Cues metadata loads, draw the row skeleton in its final place.
  // Rendering nothing made the whole page jump down once the row arrived.
  if (movies.length === 0) {
    return isLoading ? <MediaRow title="Cues" movies={[]} loading /> : null;
  }

  return (
    <MediaRow
      title="Cues"
      movies={movies}
      cueIds={cues}
      onSeeAll={() => router.push("/cues")}
    />
  );
};
