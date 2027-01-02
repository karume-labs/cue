import {
  Film,
  Heart,
  Image as ImageIcon,
  Pin,
  Share2,
} from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import type { useCredit } from "@/features/credits/gate";
import { MomentsEmptyButton } from "@/features/moments/components/MomentsEmptyButton";
import type {
  MomentKindFilter,
  MomentOriginFilter,
} from "@/features/moments/components/MomentsFilterButton";
import { router } from "@/lib/navigation";
import { useMomentsStore } from "@/stores/moments-store";

interface MomentsListEmptyProps {
  query: string;
  hasSearch: boolean;
  likedOnly: boolean;
  kind: MomentKindFilter;
  origin: MomentOriginFilter;
  credit: ReturnType<typeof useCredit>;
  onShowAll: () => void;
}

const filteredEmptyText = (
  kind: MomentKindFilter,
  origin: MomentOriginFilter,
) => {
  if (kind === "photo") {
    return "No photos yet. Open the moment sheet in the player and tap Save photo.";
  }
  if (kind === "video") return "No video moments yet.";
  if (origin === "shared") {
    return "No shared moments yet. When someone sends you a shared moment link, open it and tap Add to my moments.";
  }
  if (origin === "mine") return "No moments of your own yet.";
  return "Nothing liked yet. Double tap a moment in the reel to like it.";
};

export const MomentsListEmpty = ({
  query,
  hasSearch,
  likedOnly,
  kind,
  origin,
  credit,
  onShowAll,
}: MomentsListEmptyProps) => {
  const hasMoments = useMomentsStore((state) => state.moments.length > 0);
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
        {(likedOnly || kind === "photo") && (
          <MomentsEmptyButton
            label={likedOnly && hasMoments ? "Open the reel" : "Open Home"}
            accessibilityLabel={
              likedOnly && hasMoments
                ? "Open the reel with all moments"
                : "Open Home to find a title to watch"
            }
            onPress={() =>
              router.push(
                likedOnly && hasMoments ? "/reel" : "/(tabs)/discover",
              )
            }
          />
        )}
        {origin === "shared" && (
          <MomentsEmptyButton
            label="Show all moments"
            accessibilityLabel="Show all moments"
            onPress={onShowAll}
          />
        )}
      </View>
    );
  }

  return (
    <View className="items-center pt-16 gap-3 px-6">
      <View className="size-14 rounded-md bg-card border border-border/60 items-center justify-center">
        <Icon as={Pin} size={22} className="text-primary" />
      </View>
      <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
        No moments yet
      </Text>
      <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
        In the player, tap the pin to mark a moment. Save it with a short note,
        export it as a short video, or save a photo with subtitles. Moments save
        to your gallery.
      </Text>
      <MomentsEmptyButton
        className="mt-1"
        label="Open Home"
        accessibilityLabel="Open Home to find a title to watch"
        onPress={() => router.push("/(tabs)/discover")}
      />
      {credit.item && (
        <View className="mt-6 w-full max-w-[420px]">
          <CreditLine item={credit.item} onDismiss={credit.dismiss} />
        </View>
      )}
    </View>
  );
};
