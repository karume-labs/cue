import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

interface SettingsRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  expanded?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  bordered?: boolean;
}

/**
 * A settings card row that shows the current state first. When its bottom
 * sheet is closed the chevron points up; it points down while the sheet is
 * open.
 */
const SettingsRow = ({
  icon,
  title,
  subtitle,
  expanded = false,
  onPress,
  accessibilityLabel,
  bordered = false,
}: SettingsRowProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? title}
    accessibilityState={{ expanded }}
    className={`flex-row items-center justify-between p-5 ${bordered ? "border-t border-border/10" : ""}`}
  >
    <View className="flex-row items-center gap-4 flex-1 pr-3">
      <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
        <Icon as={icon} className="text-primary" size={20} />
      </View>
      <View className="flex-1">
        <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
          {title}
        </Text>
        <Text
          numberOfLines={2}
          className="text-[13px] leading-[18px] text-muted-foreground"
        >
          {subtitle}
        </Text>
      </View>
    </View>
    <Icon
      as={expanded ? ChevronDown : ChevronUp}
      className="text-muted-foreground/50"
      size={18}
    />
  </TouchableOpacity>
);

export default SettingsRow;
