import type { ImageSourcePropType } from "react-native";
import { Image, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { CreditItem } from "@/features/credits/types";
import { isAllowedCreditUrl } from "@/features/credits/types";

// The bundled icons. A remote iconUrl wins when the JSON sets one; without
// either, the first letter of the name stands in, so nothing is ever broken.
export const ICONS: Record<string, ImageSourcePropType> = {
  pennywise: require("~/assets/credits/pennywise.png"),
  seiyuu: require("~/assets/credits/seiyuu.png"),
  doki: require("~/assets/credits/doki.png"),
  yoink: require("~/assets/credits/yoink.png"),
  karume: require("~/assets/credits/karume.png"),
};

export interface CreditLineProps {
  item: CreditItem;
  onDismiss?: () => void;
  /** Compact glass card for the corner of the player. */
  onVideo?: boolean;
  /** A row inside the projects list instead of a standalone card. */
  inList?: boolean;
  className?: string;
}

export interface CreditIconProps {
  item: CreditItem;
  sizeClass: string;
  textClass: string;
}

export const CreditIcon: React.FC<CreditIconProps> = ({
  item,
  sizeClass,
  textClass,
}) => {
  const localIcon = item.iconAsset ? ICONS[item.iconAsset] : undefined;
  const remoteIcon =
    item.iconUrl && isAllowedCreditUrl(item.iconUrl)
      ? { uri: item.iconUrl }
      : undefined;

  // Every logo keeps its own colours and sits directly on the card, with no
  // tile behind it.
  return (
    <View className={`${sizeClass} items-center justify-center`}>
      {remoteIcon || localIcon ? (
        <Image
          source={remoteIcon ?? localIcon}
          className="w-full h-full"
          resizeMode="contain"
        />
      ) : (
        <Text className={textClass}>{item.name.slice(0, 1)}</Text>
      )}
    </View>
  );
};

export const CreditLineState = ({
  item,
  onDismiss,
  onVideo = false,
  inList = false,
  className = "",
}: CreditLineProps) => {
  const label = `From Karume Labs: ${item.name}. ${item.tagline}`;
  return { className, inList, item, label, onDismiss, onVideo };
};

export const useCreditLineState = CreditLineState;
