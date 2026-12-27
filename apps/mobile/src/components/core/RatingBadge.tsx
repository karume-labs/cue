import { Star } from "lucide-react-native";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

interface RatingBadgeProps {
  /** A number, or anything an older cache entry may hold instead. */
  rating?: number | string | null;
}

export const RatingBadge = ({ rating }: RatingBadgeProps) => {
  // A title from an old cache entry can arrive with no rating, an empty
  // string or a word. Coerce it, and draw nothing instead of crashing the
  // card. TMDB gives 0 when nobody has voted, so 0 is not a rating either.
  if (rating == null || rating === "") return null;
  const value = typeof rating === "number" ? rating : Number(rating);
  if (!Number.isFinite(value) || value <= 0) return null;

  return (
    <Badge
      variant="outline"
      className="shrink-0 flex-row items-center gap-1 bg-rating/10 border-rating/20 px-2 py-0.5"
    >
      <Icon as={Star} size={11} className="text-rating fill-rating" />
      <Text className="text-rating text-[13px] leading-[18px] font-bold">
        {value.toFixed(1)}
      </Text>
    </Badge>
  );
};
