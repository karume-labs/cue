import type React from "react";
import type { ColorValue } from "react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";

// The active tab is an icon with no label, so it also gets a small rounded
// pill behind it. Colour alone is too easy to miss. Both the bottom bar and
// the side rail use this same icon.
export interface TabIconProps {
  // biome-ignore lint/suspicious/noExplicitAny: lucide icon component
  as: any;
  color: ColorValue;
  focused: boolean;
}

export const TabIcon: React.FC<TabIconProps> = ({ as, color, focused }) => (
  <View
    className={`h-8 items-center justify-center rounded-md px-3 ${
      focused ? "bg-primary/15" : ""
    }`}
  >
    <Icon as={as} color={color} size={23} />
  </View>
);
