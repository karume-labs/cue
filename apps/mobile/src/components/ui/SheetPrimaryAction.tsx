import type { LucideIcon } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

interface SheetPrimaryActionProps {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel?: string;
  className?: string;
  iconClassName?: string;
}

// The main action of a sheet: one full-width pill with the icon before the
// label, so the icon sits in the same place on every sheet.
export const SheetPrimaryAction: React.FC<SheetPrimaryActionProps> = ({
  label,
  icon,
  onPress,
  accessibilityLabel,
  className,
  iconClassName = "text-primary-foreground",
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    className={cn(
      "min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5",
      className,
    )}
  >
    <Icon as={icon} size={18} className={iconClassName} />
    <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
      {label}
    </Text>
  </TouchableOpacity>
);
