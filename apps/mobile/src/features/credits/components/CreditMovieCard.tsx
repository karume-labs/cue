import { LinearGradient } from "expo-linear-gradient";
import { ArrowUpRight, Sparkles } from "lucide-react-native";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CreditIcon } from "@/features/credits/components/CreditLineState";
import { openCredit } from "@/features/credits/open";
import type { CreditItem } from "@/features/credits/types";
import { BACKGROUND, MIDNIGHT } from "@/lib/colors";

interface CreditMovieCardProps {
  item: CreditItem;
}

// A project shown in the movie grid. Same 2:3 poster shape as a movie card;
// tapping opens the project in the browser.
export const CreditMovieCard = ({ item }: CreditMovieCardProps) => {
  const label = `From Karume Labs: ${item.name}. ${item.tagline} Opens in browser.`;
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => openCredit(item.url)}
      accessibilityRole="link"
      accessibilityLabel={label}
      className="w-full"
    >
      <View className="w-full aspect-2/3 rounded-md overflow-hidden border border-primary/25 bg-midnight justify-between">
        <LinearGradient
          colors={[MIDNIGHT, BACKGROUND]}
          locations={[0, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View className="absolute -top-8 -right-8 size-36 rounded-full bg-primary/20" />
        <View className="absolute top-2.5 right-2.5 z-10 size-9 rounded-md items-center justify-center border border-primary/40 bg-black/40">
          <Icon as={ArrowUpRight} size={16} className="text-primary" />
        </View>
        <View className="flex-1 items-center justify-center px-4 pt-10">
          <View className="size-20 rounded-2xl bg-foreground/95 items-center justify-center border border-white/10">
            <CreditIcon
              item={item}
              sizeClass="size-14"
              textClass="text-[28px] leading-[34px] font-bold text-muted-foreground"
            />
          </View>
          <View className="mt-4 flex-row items-center gap-1 rounded-xs bg-primary/20 border border-primary/30 px-2 py-0.5">
            <Icon as={Sparkles} size={10} className="text-primary" />
            <Text className="text-primary text-[11px] leading-[15px] font-semibold">
              Karume Labs
            </Text>
          </View>
        </View>
        <View className="px-3 pb-3 pt-2">
          <Text
            numberOfLines={1}
            className="text-white font-semibold text-[13px] leading-[18px]"
          >
            {item.name}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-0.5 text-white/70 text-[12px] leading-[16px]"
          >
            {item.tagline}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};
