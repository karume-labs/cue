import { X } from "lucide-react-native";
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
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

interface CreditLineProps {
  item: CreditItem;
  onDismiss?: () => void;
  /** Extra quiet style, for the corner of the player. */
  onVideo?: boolean;
  className?: string;
}

/**
 * One small line: the icon, "From Karume Labs", then the project and its
 * tagline. Small, muted and quiet, so it never competes with the content.
 */
export const CreditLine: React.FC<CreditLineProps> = ({
  item,
  onDismiss,
  onVideo = false,
  className = "",
}) => {
  const localIcon = item.iconAsset ? ICONS[item.iconAsset] : undefined;
  const remoteIcon =
    item.iconUrl && isAllowedCreditUrl(item.iconUrl)
      ? { uri: item.iconUrl }
      : undefined;

  return (
    <Pressable
      onPress={() => openCredit(item.url)}
      accessibilityRole="link"
      accessibilityLabel={`From Karume Labs: ${item.name}. ${item.tagline}`}
      className={`flex-row items-center gap-2 ${onVideo ? "rounded-[8px] border border-white/15 bg-black/60 px-2.5 py-1.5" : ""} ${className}`}
    >
      <View className="size-5 rounded-[6px] overflow-hidden items-center justify-center bg-muted/60">
        {remoteIcon || localIcon ? (
          <Image
            source={remoteIcon ?? localIcon}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <Text
            className={`text-[11px] leading-[13px] font-bold ${onVideo ? "text-white" : "text-muted-foreground"}`}
          >
            {item.name.slice(0, 1)}
          </Text>
        )}
      </View>
      <Text
        numberOfLines={2}
        className={`flex-1 text-[13px] leading-[18px] ${onVideo ? "text-white/70" : "text-muted-foreground/80"}`}
      >
        <Text
          className={`font-semibold ${onVideo ? "text-white/90" : "text-muted-foreground"}`}
        >
          From Karume Labs
        </Text>
        {` · ${item.name}: ${item.tagline}`}
      </Text>
      {onDismiss && (
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={10}
          accessibilityLabel="Hide this credit"
          className="p-1"
        >
          <Icon
            as={X}
            size={13}
            className={onVideo ? "text-white/50" : "text-muted-foreground/50"}
          />
        </TouchableOpacity>
      )}
    </Pressable>
  );
};
