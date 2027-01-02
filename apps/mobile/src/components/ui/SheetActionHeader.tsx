import type { LucideIcon } from "lucide-react-native";
import { Image, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

interface SheetActionHeaderProps {
  title: string;
  meta?: string;
  imageUri?: string;
  icon?: LucideIcon;
}

// A sheet header with a small cover image or icon, so the title and the
// context sit on one fixed line instead of stacking as plain text.
export const SheetActionHeader: React.FC<SheetActionHeaderProps> = ({
  title,
  meta,
  imageUri,
  icon,
}) => (
  <View className="flex-row items-center gap-3">
    {imageUri ? (
      <View className="size-14 overflow-hidden rounded-md bg-muted">
        <Image
          source={{ uri: imageUri }}
          className="h-full w-full"
          resizeMode="cover"
        />
      </View>
    ) : icon ? (
      <View className="size-14 items-center justify-center rounded-md bg-primary/10">
        <Icon as={icon} size={24} className="text-primary" />
      </View>
    ) : null}
    <View className="flex-1">
      <Text
        numberOfLines={2}
        className="text-[20px] leading-[26px] font-bold text-foreground"
      >
        {title}
      </Text>
      {meta ? (
        <Text
          numberOfLines={2}
          className="mt-0.5 text-muted-foreground text-[13px] leading-[18px]"
        >
          {meta}
        </Text>
      ) : null}
    </View>
  </View>
);
