import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

export interface SheetActionRowItem {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel?: string;
  value?: string;
  destructive?: boolean;
  showChevron?: boolean;
}

interface SheetActionGroupProps {
  actions: SheetActionRowItem[];
  className?: string;
}

// Settings-style rows in one rounded card. Every row starts with the same
// icon column; a value and chevron sit on the right, and destructive rows use
// a dimmed neutral colour, not red.
export const SheetActionGroup: React.FC<SheetActionGroupProps> = ({
  actions,
  className,
}) => {
  if (actions.length === 0) return null;
  return (
    <View
      className={cn(
        "overflow-hidden rounded-md border border-border/70 bg-muted/60",
        className,
      )}
    >
      {actions.map((action, index) => {
        const color = action.destructive
          ? "text-muted-foreground"
          : "text-foreground";
        return (
          <TouchableOpacity
            key={action.key}
            onPress={action.onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel ?? action.label}
            className={cn(
              "min-h-14 flex-row items-center gap-3 px-4 py-3.5",
              index > 0 && "border-t border-border/40",
            )}
          >
            <Icon as={action.icon} size={18} className={color} />
            <Text
              numberOfLines={1}
              className={cn(
                "flex-1 text-[15px] leading-[22px] font-semibold",
                color,
              )}
            >
              {action.label}
            </Text>
            {action.value ? (
              <Text
                numberOfLines={1}
                className="max-w-[45%] text-primary text-[14px] leading-[20px] font-semibold"
              >
                {action.value}
              </Text>
            ) : null}
            {action.showChevron && !action.destructive ? (
              <Icon
                as={ChevronRight}
                size={18}
                className="text-muted-foreground"
              />
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
