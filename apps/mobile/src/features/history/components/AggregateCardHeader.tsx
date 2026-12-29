import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { Movie } from "@/types/movie";

interface AggregateCardHeaderProps {
  movie: Movie;
  badge?: string;
  subtitle?: string;
}

export const AggregateCardHeader: React.FC<AggregateCardHeaderProps> = ({
  movie,
  badge,
  subtitle,
}) => (
  <>
    <View className="flex-row items-center flex-wrap gap-1.5 mt-1">
      {badge && (
        <View className="rounded-xs bg-primary/15 px-1.5 py-0.5">
          <Text className="text-[11px] leading-[15px] font-bold text-primary">
            {badge}
          </Text>
        </View>
      )}
      {movie.year ? (
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {movie.year}
        </Text>
      ) : null}
      {movie.genres.length > 0 && (
        <>
          <Text className="text-[13px] leading-[18px] text-muted-foreground/50">
            •
          </Text>
          <Text
            numberOfLines={1}
            className="flex-1 text-[13px] leading-[18px] text-muted-foreground"
          >
            {movie.genres.slice(0, 2).join(", ")}
          </Text>
        </>
      )}
    </View>
    {subtitle && (
      <Text
        numberOfLines={2}
        className="mt-1 text-[12px] leading-[16px] text-muted-foreground"
      >
        {subtitle}
      </Text>
    )}
  </>
);
