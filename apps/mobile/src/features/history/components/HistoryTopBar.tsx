import { History as HistoryIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/ui/BackButton";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

interface HistoryTopBarProps {
  enabled: boolean;
  itemCount: number;
  onBack: () => void;
  onClearAll: () => void;
  onEnableTracking: () => void;
}

export const HistoryTopBar: React.FC<HistoryTopBarProps> = ({
  enabled,
  itemCount,
  onBack,
  onClearAll,
  onEnableTracking,
}) => (
  <>
    <SafeAreaView edges={["top", "left", "right"]}>
      <View className="flex-row items-center gap-3 px-4 py-3">
        <BackButton onPress={onBack} />
        <Text variant="title" className="flex-1 text-foreground">
          Watch History
        </Text>
        {itemCount > 0 && (
          <TouchableOpacity
            onPress={onClearAll}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear all watch history"
            className="min-h-9 justify-center px-2"
          >
            <Text className="text-primary/70 text-[13px] leading-[18px] font-semibold">
              Clear all
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>

    {!enabled && (
      <View className="mx-5 mt-2 rounded-md border border-primary/30 bg-primary/10 p-4">
        <View className="flex-row gap-3">
          <View className="size-9 rounded-md bg-primary/15 items-center justify-center">
            <Icon as={HistoryIcon} size={18} className="text-primary" />
          </View>
          <View className="flex-1">
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              History tracking is off
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
              New watches and progress are not saved. Existing items stay here
              until you clear them.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onEnableTracking}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Turn on history tracking"
          className="mt-3 h-10 rounded-md border border-primary/30 bg-primary/15 items-center justify-center"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-primary">
            Turn on tracking
          </Text>
        </TouchableOpacity>
      </View>
    )}
  </>
);
