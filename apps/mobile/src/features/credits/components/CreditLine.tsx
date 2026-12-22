import { ArrowUpRight, X } from "lucide-react-native";
import {
  Image,
  type ImageSourcePropType,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "@/components/ui/icon";
import { LongPressTip } from "@/components/ui/long-press-tip";
import { Text } from "@/components/ui/text";
import { useLongPressTip } from "@/lib/hooks/useLongPressTip";
import { openCredit } from "../open";
import { type CreditItem, isAllowedCreditUrl } from "../types";

// The bundled icons. A remote iconUrl wins when the JSON sets one; without
// either, the first letter of the name stands in, so nothing is ever broken.
const ICONS: Record<string, ImageSourcePropType> = {
  pennywise: require("../../../../assets/credits/pennywise.png"),
  seiyuu: require("../../../../assets/credits/seiyuu.png"),
  doki: require("../../../../assets/credits/doki.png"),
  yoink: require("../../../../assets/credits/yoink.png"),
  karume: require("../../../../assets/credits/karume.png"),
};

const KARUME_LOGO = ICONS.karume;
const LIGHT_TILE = "#EDE9FE";

interface CreditLineProps {
  item: CreditItem;
  onDismiss?: () => void;
  /** Compact glass card for the corner of the player. */
  onVideo?: boolean;
  /** A row inside the projects list instead of a standalone card. */
  inList?: boolean;
  className?: string;
}

const CreditIcon: React.FC<{
  item: CreditItem;
  sizeClass: string;
  textClass: string;
}> = ({ item, sizeClass, textClass }) => {
  const localIcon = item.iconAsset ? ICONS[item.iconAsset] : undefined;
  const remoteIcon =
    item.iconUrl && isAllowedCreditUrl(item.iconUrl)
      ? { uri: item.iconUrl }
      : undefined;

  // The Karume Labs mark is dark pixel art, so it sits on a light tile where
  // it stays clear on both themes.
  const onLightTile = item.iconAsset === "karume";

  return (
    <View
      className={`${sizeClass} rounded-xl overflow-hidden items-center justify-center border ${
        onLightTile ? "border-transparent" : "bg-muted border-border/60"
      }`}
      style={onLightTile ? { backgroundColor: LIGHT_TILE } : undefined}
    >
      {remoteIcon || localIcon ? (
        <Image
          source={remoteIcon ?? localIcon}
          className="w-full h-full"
          resizeMode={onLightTile && localIcon ? "contain" : "cover"}
        />
      ) : (
        <Text className={textClass}>{item.name.slice(0, 1)}</Text>
      )}
    </View>
  );
};

const Eyebrow: React.FC<{ item: CreditItem; onVideo?: boolean }> = ({
  item,
  onVideo = false,
}) => {
  const mark = onVideo ? 14 : 16;
  return (
    <View className="flex-row items-center gap-1.5">
      <View
        className="items-center justify-center overflow-hidden rounded-[4px]"
        style={{ width: mark, height: mark, backgroundColor: LIGHT_TILE }}
      >
        <Image
          source={KARUME_LOGO}
          style={{ width: mark - 2, height: mark - 2 }}
          resizeMode="contain"
        />
      </View>
      <Text className="text-[11px] leading-[15px] font-bold uppercase tracking-[1.2px] text-primary">
        {item.category === "studio" ? "From the maker" : "From Karume Labs"}
      </Text>
    </View>
  );
};

/**
 * A quiet card for the developer's own projects, shown at rest moments: a
 * small brand label, the project icon, name and tagline, and a link out.
 */
export const CreditLine: React.FC<CreditLineProps> = ({
  item,
  onDismiss,
  onVideo = false,
  inList = false,
  className = "",
}) => {
  const label = `From Karume Labs: ${item.name}. ${item.tagline}`;
  const { tip, showTip } = useLongPressTip();

  if (onVideo) {
    return (
      <View
        className={`rounded-xl border border-primary/25 bg-card/95 ${className}`}
      >
        <View className="overflow-hidden rounded-xl">
          <View className="flex-row items-center justify-between pl-3 pr-1.5 pt-2 pb-0.5">
            <Eyebrow item={item} onVideo />
            {onDismiss && (
              <TouchableOpacity
                onPress={onDismiss}
                onLongPress={() => showTip("Hide credit")}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Hide this credit"
                className="size-6 items-center justify-center"
              >
                <Icon as={X} size={12} className="text-muted-foreground" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            onPress={() => openCredit(item.url)}
            activeOpacity={0.75}
            accessibilityRole="link"
            accessibilityLabel={label}
            className="flex-row items-center gap-2.5 px-3 pt-1 pb-2.5"
          >
            <CreditIcon
              item={item}
              sizeClass="size-8"
              textClass="text-[13px] leading-[18px] font-bold text-muted-foreground"
            />
            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-[13px] leading-[18px] font-bold text-card-foreground"
              >
                {item.name}
              </Text>
              <Text
                numberOfLines={1}
                className="text-[12px] leading-[16px] text-muted-foreground"
              >
                {item.tagline}
              </Text>
            </View>
            <View className="size-6 rounded-full bg-secondary items-center justify-center">
              <Icon as={ArrowUpRight} size={13} className="text-primary" />
            </View>
          </TouchableOpacity>
        </View>
        <LongPressTip
          tip={tip}
          className="right-0"
          style={{ top: "100%", marginTop: 8 }}
        />
      </View>
    );
  }

  if (inList) {
    return (
      <TouchableOpacity
        onPress={() => openCredit(item.url)}
        activeOpacity={0.7}
        accessibilityRole="link"
        accessibilityLabel={label}
        className={`flex-row items-center gap-4 p-5 ${className}`}
      >
        <CreditIcon
          item={item}
          sizeClass="size-11"
          textClass="text-[15px] leading-[22px] font-bold text-muted-foreground"
        />
        <View className="flex-1">
          <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
            {item.name}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground"
          >
            {item.tagline}
          </Text>
        </View>
        <View className="size-9 rounded-full bg-muted/70 items-center justify-center">
          <Icon as={ArrowUpRight} size={15} className="text-muted-foreground" />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View
      className={`overflow-hidden rounded-2xl border border-primary/20 bg-card ${className}`}
    >
      <View className="flex-row items-center justify-between pl-4 pr-2.5 pt-3 pb-1">
        <Eyebrow item={item} />
        {onDismiss && (
          <TouchableOpacity
            onPress={onDismiss}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Hide this credit"
            className="size-7 rounded-full bg-muted/60 items-center justify-center"
          >
            <Icon as={X} size={12} className="text-muted-foreground" />
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity
        onPress={() => openCredit(item.url)}
        activeOpacity={0.75}
        accessibilityRole="link"
        accessibilityLabel={label}
        className="flex-row items-center gap-3 px-4 pt-1.5 pb-4"
      >
        <CreditIcon
          item={item}
          sizeClass="size-12"
          textClass="text-[17px] leading-[24px] font-bold text-muted-foreground"
        />
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-[16px] leading-[22px] font-semibold text-foreground"
          >
            {item.name}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground"
          >
            {item.tagline}
          </Text>
        </View>
        <View className="size-9 rounded-full bg-primary/15 items-center justify-center">
          <Icon as={ArrowUpRight} size={16} className="text-primary" />
        </View>
      </TouchableOpacity>
    </View>
  );
};
