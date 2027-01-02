import type { LucideIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

export interface SheetActionTileItem {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel?: string;
}

interface SheetActionTilesProps {
  actions: SheetActionTileItem[];
}

// Short actions sit as equal tiles with the icon over the label. Three tiles
// fit on one row; more than three wrap to two columns so no label is cut off.
export const SheetActionTiles: React.FC<SheetActionTilesProps> = ({
  actions,
}) => {
  if (actions.length === 0) return null;
  const perRow = actions.length > 3 ? 2 : actions.length;
  const rows: SheetActionTileItem[][] = [];
  for (let index = 0; index < actions.length; index += perRow) {
    rows.push(actions.slice(index, index + perRow));
  }
  return (
    <View className="gap-2">
      {rows.map((row) => (
        <View
          key={row.map((action) => action.key).join("-")}
          className="flex-row gap-2"
        >
          {row.map((action) => (
            <TouchableOpacity
              key={action.key}
              onPress={action.onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={action.accessibilityLabel ?? action.label}
              className="min-h-[76px] flex-1 items-center justify-center gap-1.5 rounded-md border border-border/70 bg-muted px-2 py-3"
            >
              <Icon as={action.icon} size={20} className="text-foreground" />
              <Text
                numberOfLines={2}
                className="text-center text-foreground text-[13px] leading-[16px] font-semibold"
              >
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
          {row.length < perRow ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
};
