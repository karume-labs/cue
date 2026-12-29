import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { ClipCard } from "@/features/clips/components/ClipCard";
import type { MediaGroup } from "@/features/clips/group-by-media";
import { tabContentBottom } from "@/lib/constants";
import { useResponsive } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tab-bar-scroll";
import type { Clip } from "@/stores/clips-store";

interface ClipsGroupListProps {
  groups: MediaGroup<Clip>[];
  categoryName: (id?: string) => string | undefined;
  onOpen: (clipId: string) => void;
  onMore: (clip: Clip) => void;
}

export const ClipsGroupList: React.FC<ClipsGroupListProps> = ({
  groups,
  categoryName,
  onOpen,
  onMore,
}) => {
  const insets = useSafeAreaInsets();
  const { sideRail } = useResponsive();
  const tabScroll = useTabBarScroll();

  return (
    <FlatList
      {...tabScroll}
      data={groups}
      keyExtractor={(group) => group.mediaId}
      style={{ flex: 1 }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: 900,
        alignSelf: "center",
        paddingHorizontal: 20,
        paddingBottom: tabContentBottom(insets.bottom, sideRail),
      }}
      showsVerticalScrollIndicator={false}
      renderItem={({ item: group }) => (
        <View className="mb-6">
          <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            {group.title}
          </Text>
          <View className="gap-2">
            {group.items.map((clip) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                categoryName={categoryName(clip.categoryId)}
                onOpen={() => onOpen(clip.id)}
                onMore={() => onMore(clip)}
              />
            ))}
          </View>
        </View>
      )}
    />
  );
};
