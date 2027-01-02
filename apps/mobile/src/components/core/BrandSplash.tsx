import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BACKGROUND } from "@/lib/colors";

// The native splash draws the same image at expo-splash-screen's default
// imageWidth of 100 dp, which shows the reel at 152 px on this 416 dpi phone.
// The reel fills 60% of the asset, so 97.4 dp keeps the visible mark at the
// same 152 px and the mark does not jump at the hand-off.
const MARK_SIZE = 97.4;
const FADE_MS = 260;
// Hold the maker line on screen after the native splash has hidden, so it is
// readable and does not flash away during a fast start.
const MIN_SHOW_MS = 1600;

const SPLASH_LOGO = require("~/public/core/splash-icon.png");
const KARUME_LOGO = require("~/assets/credits/karume.png");

interface BrandSplashProps {
  /** The app is ready, so the overlay can fade straight into the first screen. */
  ready: boolean;
  /** Go straight to the screen behind with no fade, e.g. an update block. */
  skipFade?: boolean;
  /** Called once the overlay is on screen so the native splash can hide. */
  onShown: () => void;
  onDone: () => void;
}

// The start screen after the Android splash: the Cue mark in the middle and a
// compact two-line maker note at the bottom, with a dimmed "from" above
// "Karume Labs" and its mark, like a studio start screen.
export const BrandSplash: React.FC<BrandSplashProps> = ({
  ready,
  skipFade = false,
  onShown,
  onDone,
}) => {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(1)).current;
  const shownRef = useRef(false);
  const [shown, setShown] = useState(false);
  const [minShown, setMinShown] = useState(false);
  // The splash is always black, in both themes, so nothing flashes when the
  // Android splash hands over to this overlay.
  const background = BACKGROUND;

  // Start the hold timer only once this overlay has laid out and starts to
  // replace the native splash. The old timer started at mount, while the
  // native splash still covered it, so the line could fade out at once.
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setMinShown(true), MIN_SHOW_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  useEffect(() => {
    if (!ready || !shown || !minShown) return;
    // A launch update block takes over with no fade: the splash goes away in
    // the same commit that opens the block, so the home screen never shows.
    if (skipFade) {
      onDone();
      return;
    }
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_MS,
      useNativeDriver: true,
    });
    fade.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => fade.stop();
  }, [ready, shown, minShown, skipFade, opacity, onDone]);

  const handleLayout = () => {
    if (shownRef.current) return;
    shownRef.current = true;
    setShown(true);
    onShown();
  };

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: background,
          opacity,
          zIndex: 100,
          elevation: 100,
        },
      ]}
    >
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Image
          source={SPLASH_LOGO}
          style={{ width: MARK_SIZE, height: MARK_SIZE }}
          resizeMode="contain"
        />
      </View>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: insets.bottom + 28,
          alignItems: "center",
        }}
      >
        <Text className="text-[12px] leading-[16px] font-medium text-white/45">
          from
        </Text>
        <View className="flex-row items-center gap-1.5">
          {/* The actual Karume Labs mark in its own colours, straight on the
              black splash with no tile or white background behind it. */}
          <Image
            source={KARUME_LOGO}
            style={{ width: 22, height: 22 }}
            resizeMode="contain"
          />
          <Text className="text-[16px] leading-[22px] font-bold tracking-[0.2px] text-primary">
            Karume Labs
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};
