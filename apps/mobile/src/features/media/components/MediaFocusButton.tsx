import { Maximize2, Minimize2 } from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

interface MediaFocusButtonProps {
  focused?: boolean;
  onPress: () => void;
}

export const MediaFocusButton = ({
  focused = false,
  onPress,
}: MediaFocusButtonProps) => (
  <HelpTouchable
    help={HELP.detailFocus(focused)}
    onPress={onPress}
    className={`size-10 items-center justify-center rounded-md border ${focused ? "bg-background border-border/40" : "bg-black/45 border-white/15"}`}
    hitSlop={8}
    accessibilityRole="button"
    accessibilityLabel={focused ? "Exit poster focus" : "Focus on poster"}
  >
    <Icon
      as={focused ? Minimize2 : Maximize2}
      size={20}
      className={focused ? "text-foreground" : "text-white"}
    />
  </HelpTouchable>
);
