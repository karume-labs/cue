import { RotateCcw, Sparkles } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { refreshCredits } from "@/features/credits/credit-source";
import type { useAttributionsScreenState } from "@/features/settings/components/use-attributions-screen-state";

interface AttributionsScreenContentPart2Props {
  state: ReturnType<typeof useAttributionsScreenState>;
}

export const AttributionsScreenContentPart2 = ({
  state,
}: AttributionsScreenContentPart2Props) => {
  const { dismissedCount, enabled, resetDismissals, setList, updateSettings } =
    state;
  return (
    <>
      <View className="flex-row items-center justify-between p-5">
        <View className="flex-1 pr-3">
          <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
            Show credits for my other projects
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            A few movie cards while browsing, and one quiet card at rest. Off
            stops the check for new ones.
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
            <Icon as={Sparkles} className="text-primary" size={20} />
          </View>
          <Switch
            checked={enabled}
            onCheckedChange={(value) =>
              updateSettings({ creditsEnabled: value })
            }
            accessibilityLabel="Show credits for my other projects"
          />
        </View>
      </View>

      <TouchableOpacity
        onPress={resetDismissals}
        activeOpacity={0.7}
        className="flex-row items-center justify-between p-5 border-t border-border/10"
      >
        <View className="flex-1">
          <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
            Reset dismissed items
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {dismissedCount === 0
              ? "Nothing is dismissed"
              : `${dismissedCount} hidden for 30 days. Tap to show them again.`}
          </Text>
        </View>
        <Icon as={RotateCcw} size={18} className="text-muted-foreground/60" />
      </TouchableOpacity>

      {__DEV__ && (
        <TouchableOpacity
          onPress={async () => {
            const result = await refreshCredits({ force: true });
            setList(result.list);
          }}
          activeOpacity={0.7}
          className="flex-row items-center justify-between p-5 border-t border-border/10"
        >
          <View className="flex-1">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              Refresh now (debug)
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              Ignores the 12 hour wait. Debug builds only.
            </Text>
          </View>
          <Icon as={RotateCcw} size={18} className="text-muted-foreground/60" />
        </TouchableOpacity>
      )}
    </>
  );
};
