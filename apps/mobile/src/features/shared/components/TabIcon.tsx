import type { LucideIcon } from "lucide-react-native";
import { Compass, Library, Pin, Settings } from "lucide-react-native";
import type React from "react";
import type { ColorValue } from "react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";

const TAB_ICONS: Record<string, LucideIcon> = {
  discover: Compass,
  library: Library,
  moments: Pin,
  settings: Settings,
};

// The active tab is an icon with no label, so it also gets a small rounded
// pill behind it. Colour alone is too easy to miss. Both the bottom bar and
// the side rail use this same icon. On the vertical rail the pill is turned
// the same way as the rail: narrower and taller instead of wide and short.
export interface TabIconProps {
  name: string;
  color: ColorValue;
  focused: boolean;
  vertical?: boolean;
}

export const TabIcon: React.FC<TabIconProps> = ({
  name,
  color,
  focused,
  vertical = false,
}) => {
  const Glyph = TAB_ICONS[name];
  if (!Glyph) return null;
  return (
    <View
      className={`items-center justify-center rounded-sm ${
        vertical ? "w-8 py-3" : "h-8 px-3"
      } ${focused ? "bg-primary/15" : ""}`}
    >
      <Icon as={Glyph} color={color} size={23} />
    </View>
  );
};
