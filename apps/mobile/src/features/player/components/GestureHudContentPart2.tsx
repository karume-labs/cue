import { View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { useGestureHudState } from "@/features/player/components/use-gesture-hud-state";
import {
  BOOST_COLOR,
  ICON_BUTTON,
  ICON_RADIUS,
  KNOB_SIZE,
  TRACK_HEIGHT,
  TRACK_WIDTH,
} from "@/features/player/components/use-gesture-hud-state";

interface GestureHudContentPart2Props {
  state: ReturnType<typeof useGestureHudState>;
}

export const GestureHudContentPart2 = ({
  state,
}: GestureHudContentPart2Props) => {
  const {
    LevelIcon,
    boostHeight,
    buttonLabel,
    colors,
    inBoost,
    isBrightness,
    isMutedOrDim,
    knobBottom,
    pan,
    primaryHeight,
    toggleMuteOrDim,
  } = state;
  return (
    <>
      <HelpTouchable
        onPress={toggleMuteOrDim}
        help={
          isBrightness
            ? HELP.gestureBrightnessToggle(isMutedOrDim)
            : HELP.gestureVolumeToggle(isMutedOrDim)
        }
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        hitSlop={6}
        style={{
          width: ICON_BUTTON,
          height: ICON_BUTTON,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: ICON_RADIUS,
          backgroundColor: colors.border,
        }}
      >
        <Icon
          as={LevelIcon}
          size={17}
          className={isMutedOrDim ? "text-primary" : "text-foreground"}
        />
      </HelpTouchable>
      {/* The track area is taller and wider than the track itself, so a
            finger can grab it easily. The icon button sits beside this pan
            detector, so a tap on it never starts a drag. */}
      <GestureDetector gesture={pan}>
        <View
          style={{
            width: 36,
            height: TRACK_HEIGHT,
            marginTop: 8,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: TRACK_WIDTH,
              height: TRACK_HEIGHT,
              borderRadius: TRACK_WIDTH / 2,
              backgroundColor: colors.border,
              overflow: "hidden",
            }}
          >
            {primaryHeight > 0 && (
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: primaryHeight,
                  backgroundColor: colors.primary,
                }}
              />
            )}
            {boostHeight > 0 && (
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: primaryHeight,
                  height: boostHeight,
                  backgroundColor: BOOST_COLOR,
                }}
              />
            )}
          </View>
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              bottom: knobBottom,
              width: KNOB_SIZE,
              height: KNOB_SIZE,
              borderRadius: KNOB_SIZE / 2,
              backgroundColor: colors.foreground,
              borderWidth: 2,
              borderColor: inBoost ? BOOST_COLOR : colors.primary,
            }}
          />
        </View>
      </GestureDetector>
    </>
  );
};
