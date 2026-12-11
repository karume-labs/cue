import type { LucideIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

interface FloatingSwitchProps {
  /** What the button takes the user to, not the view that is open now. */
  label: string;
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** Distance from the bottom edge, so the button clears the tab bar. */
  bottom: number;
  /** A dot for something the other view waits on, such as a download. */
  badge?: boolean;
}

// One button that swaps between two views of the same screen. It sits above the
// tab bar, so the list keeps the whole screen and there is no row of tabs to
// read through on a phone.
const FloatingSwitch = ({
  label,
  icon,
  accessibilityLabel,
  onPress,
  bottom,
  badge = false,
}: FloatingSwitchProps) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    className="absolute right-5 flex-row items-center gap-2 rounded-full bg-primary px-4 min-h-12"
    style={{
      bottom,
      elevation: 8,
      shadowColor: "#000",
      shadowOpacity: 0.35,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    }}
  >
    <Icon as={icon} size={18} className="text-primary-foreground" />
    <Text className="text-primary-foreground text-[15px] leading-[22px] font-semibold">
      {label}
    </Text>
    {badge && <View className="size-2 rounded-full bg-primary-foreground" />}
  </TouchableOpacity>
);

export default FloatingSwitch;
