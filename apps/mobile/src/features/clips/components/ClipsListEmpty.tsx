import {
  Film,
  Heart,
  Image as ImageIcon,
  Scissors,
  Share2,
} from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type {
  ClipKindFilter,
  ClipOriginFilter,
} from "@/features/clips/components/ClipsFilterButton";
import { CreditLine } from "@/features/credits/components/CreditLine";
import type { useCredit } from "@/features/credits/gate";

interface ClipsListEmptyProps {
  query: string;
  hasSearch: boolean;
  likedOnly: boolean;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
  credit: ReturnType<typeof useCredit>;
}

const filteredEmptyText = (kind: ClipKindFilter, origin: ClipOriginFilter) => {
  if (kind === "photo") {
    return "No photos yet. Open the clip sheet in the player and tap Save photo.";
  }
  if (kind === "video") return "No video clips yet.";
  if (origin === "shared") {
    return "No shared clips yet. Open a shared clip link and tap Add to my clips.";
  }
  if (origin === "mine") return "No clips of your own yet.";
  return "Nothing liked yet. Double tap a moment in the reel to like it.";
};

export const ClipsListEmpty: React.FC<ClipsListEmptyProps> = ({
  query,
  hasSearch,
  likedOnly,
  kind,
  origin,
  credit,
}) => {
  if (hasSearch) {
    return (
      <View className="px-5 py-10 items-center">
        <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
          Nothing here matches "{query.trim()}".
        </Text>
      </View>
    );
  }

  if (likedOnly || kind !== "all" || origin !== "all") {
    return (
      <View className="px-5 py-10 items-center">
        <Icon
          as={
            likedOnly
              ? Heart
              : origin === "shared"
                ? Share2
                : kind === "photo"
                  ? ImageIcon
                  : Film
          }
          size={22}
          className="text-muted-foreground"
        />
        <Text className="mt-3 text-muted-foreground text-[15px] leading-[22px] text-center">
          {filteredEmptyText(kind, origin)}
        </Text>
      </View>
    );
  }

  return (
    <View className="items-center pt-16 gap-3 px-6">
      <View className="size-14 rounded-md bg-card border border-border/60 items-center justify-center">
        <Icon as={Scissors} size={22} className="text-primary" />
      </View>
      <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
        No clips yet
      </Text>
      <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
        In the player, tap the scissors to mark a moment. Save it with a short
        note, export it as a short video, or save a photo with subtitles. Clips
        save to your gallery.
      </Text>
      {credit.item && (
        <View className="mt-6 w-full max-w-[420px]">
          <CreditLine item={credit.item} onDismiss={credit.dismiss} />
        </View>
      )}
    </View>
  );
};
