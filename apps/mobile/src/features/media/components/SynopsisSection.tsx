import { View } from "react-native";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { Text } from "@/components/ui/Text";
import type { Movie } from "@/types/movie";

interface SynopsisSectionProps {
  movie: Movie;
}

// Collapsible plot summary with a Read more / Show less toggle.
export const SynopsisSection = ({ movie }: SynopsisSectionProps) => (
  <View className="mb-8">
    <Text variant="headline" className="text-foreground mb-2">
      Synopsis
    </Text>
    <ExpandableText
      variant="body"
      className="text-muted-foreground"
      collapsedLines={4}
      toggleClassName="mt-2"
    >
      {movie.description_full || movie.summary || ""}
    </ExpandableText>
  </View>
);
