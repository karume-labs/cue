import { X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { OutlineProgress } from "@/components/ui/OutlineProgress";
import { Text } from "@/components/ui/Text";
import { HelpProviderContentPart2 } from "@/features/help/HelpProviderContentPart2";
import {
  HELP_TIP_MS,
  HelpContext,
  TIP_RADIUS,
} from "@/features/help/help-context";
import type { useHelpProviderState } from "@/features/help/use-help-provider-state";

interface HelpProviderContentProps {
  state: ReturnType<typeof useHelpProviderState>;
}

export const HelpProviderContent = ({ state }: HelpProviderContentProps) => {
  const {
    children,
    clearTip,
    colors,
    dialog,
    openTipDialog,
    progress,
    tip,
    tipBottom,
    value,
    width,
  } = state;
  return (
    <HelpContext.Provider value={value}>
      {children}

      {tip && !dialog ? (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: tipBottom,
            alignItems: "center",
            paddingHorizontal: 20,
            zIndex: 9999,
            elevation: 40,
          }}
        >
          <View
            key={tip.key}
            style={{ maxWidth: Math.min(560, width - 40) }}
            className="flex-row items-center rounded-md bg-card pl-4 pr-2 py-1.5"
          >
            <OutlineProgress
              progress={progress}
              radius={TIP_RADIUS}
              color={colors.primary}
              trackColor={colors.primary}
              trackOpacity={0.35}
              strokeWidth={1.5}
            />
            <TouchableOpacity
              onPress={openTipDialog}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${tip.content.label}. Open help`}
              accessibilityHint="Opens a description of what this button does"
              accessibilityLiveRegion="polite"
              focusable
              delayLongPress={HELP_TIP_MS}
              className="min-w-0 flex-1 py-0.5 pr-1"
            >
              <Text className="flex-shrink text-foreground text-[14px] leading-[20px] font-semibold">
                {tip.content.label}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={clearTip}
              activeOpacity={0.7}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Dismiss label"
              focusable
              className="shrink-0 items-center justify-center rounded-full p-1.5"
            >
              <Icon as={X} size={14} className="text-muted-foreground" />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <HelpProviderContentPart2 state={state} />
    </HelpContext.Provider>
  );
};
