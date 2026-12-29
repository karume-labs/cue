import { Portal } from "@rn-primitives/portal";
import { Animated, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useScreenTipState } from "@/features/onboarding/components/use-screen-tip-state";
import { TIPS } from "@/features/onboarding/tips";
import { tabBarSpace } from "@/lib/constants";

interface ScreenTipContentProps {
  state: ReturnType<typeof useScreenTipState>;
}

export const ScreenTipContent = ({ state }: ScreenTipContentProps) => {
  const {
    anim,
    bottom,
    inline,
    insets,
    markAllTipsSeen,
    setShown,
    sideRail,
    tipId,
  } = state;
  const { icon, title, body } = TIPS[tipId];
  const offset = bottom ?? tabBarSpace(insets.bottom, sideRail);

  const dismiss = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => setShown(false));
  };

  const card = (
    <Animated.View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: offset,
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            }),
          },
        ],
      }}
      className="px-4 items-center"
    >
      <View className="w-full max-w-[560px] bg-card border border-border rounded-md p-4">
        <View className="flex-row items-center gap-3">
          <View className="size-10 rounded-md bg-primary/15 items-center justify-center">
            <Icon as={icon} size={20} className="text-primary" />
          </View>
          <Text className="flex-1 text-foreground font-bold text-[17px] leading-[24px]">
            {title}
          </Text>
        </View>

        <Text className="text-muted-foreground text-[15px] leading-[22px] mt-2">
          {body}
        </Text>

        <View className="flex-row items-center justify-between mt-4">
          <TouchableOpacity
            onPress={markAllTipsSeen}
            accessibilityRole="button"
            accessibilityLabel="Turn off these tips"
            className="px-2 py-2"
          >
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-semibold">
              Turn off tips
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel="Close this tip"
            className="px-5 py-2.5 rounded-md bg-primary"
          >
            <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  if (inline) return card;
  return <Portal name={`screen-tip-${tipId}`}>{card}</Portal>;
};
