import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { MomentCard } from "@/features/moments/components/MomentCard";
import type { MediaGroup } from "@/features/moments/group-by-media";
import { tabContentBottom } from "@/lib/constants";
import { useResponsive } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tab-bar-scroll";
import type { Moment } from "@/stores/moments-store";

interface MomentsGroupListProps {
  groups: MediaGroup<Moment>[];
  categoryName: (id?: string) => string | undefined;
  onOpen: (momentId: string) => void;
  onMore: (moment: Moment) => void;
}

export const MomentsGroupList: React.FC<MomentsGroupListProps> = ({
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
            {group.items.map((moment) => (
              <MomentCard
                key={moment.id}
                moment={moment}
                categoryName={categoryName(moment.categoryId)}
                onOpen={() => onOpen(moment.id)}
                onMore={() => onMore(moment)}
              />
            ))}
          </View>
        </View>
      )}
    />
  );
};
