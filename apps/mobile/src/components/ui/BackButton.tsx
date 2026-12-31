import { ChevronLeft } from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { router } from "@/lib/navigation";

interface BackButtonProps {
  onPress?: () => void;
  hitSlop?: number;
}

// The standard back button for nested pages, the same one the About screen
// uses in Settings.
export const BackButton = ({ onPress, hitSlop }: BackButtonProps) => (
  <HelpTouchable
    help={HELP.back}
    onPress={onPress ?? (() => router.back())}
    hitSlop={hitSlop}
    accessibilityRole="button"
    accessibilityLabel="Back"
    className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
  >
    <Icon as={ChevronLeft} size={20} className="text-foreground" />
  </HelpTouchable>
);
