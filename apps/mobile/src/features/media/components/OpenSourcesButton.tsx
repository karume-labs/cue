import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { openSources } from "@/features/media/services/pick-source/route-builder";
import type { Movie } from "@/types/movie";

interface OpenSourcesButtonProps {
  movie: Movie;
  season: number;
  onBeforeOpen?: () => void;
  className?: string;
}

export const OpenSourcesButton = ({
  movie,
  season,
  onBeforeOpen,
  className = "mt-2",
}: OpenSourcesButtonProps) => (
  <Button
    className={`${className} min-h-10 px-4 rounded-md`}
    accessibilityLabel="Open the full source list for this season"
    onPress={() => {
      onBeforeOpen?.();
      openSources(movie, "stream", { season });
    }}
  >
    <Text className="font-bold">Open source list</Text>
  </Button>
);
