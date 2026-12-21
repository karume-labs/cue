import { useEffect, useRef } from "react";
import {
  Animated,
  Appearance,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// The native splash draws the same image at expo-splash-screen's default
// imageWidth of 100 dp, which shows the reel at 152 px on this 416 dpi phone.
// The reel fills 60% of the asset, so 97.4 dp keeps the visible mark at the
// same 152 px and the mark does not jump at the hand-off.
const MARK_SIZE = 97.4;
const FADE_MS = 260;

const SPLASH_LOGO = require("@/../public/core/splash-icon.png");
const KARUME_LOGO = require("@/../assets/credits/karume.png");

interface BrandSplashProps {
  /** The app is ready, so the overlay can fade straight into the first screen. */
  ready: boolean;
  /** Called once the overlay is on screen so the native splash can hide. */
  onShown: () => void;
  onDone: () => void;
}

// The start screen after the Android splash: the Cue mark in the middle and a
// quiet "from Karume Labs" line with the Karume Labs logo at the bottom, like
// the maker line on the WhatsApp start screen. The colour follows the native
// splash so the hand-off does not flash.
export const BrandSplash: React.FC<BrandSplashProps> = ({
  ready,
  onShown,
  onDone,
}) => {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(1)).current;
  const shownRef = useRef(false);
  const dark = Appearance.getColorScheme() === "dark";
  const background = dark ? "#0A0A0B" : "#1E1038";

  useEffect(() => {
    if (!ready) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_MS,
      useNativeDriver: true,
    });
    fade.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => fade.stop();
  }, [ready, opacity, onDone]);

  const handleLayout = () => {
    if (shownRef.current) return;
    shownRef.current = true;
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
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            opacity: 0.62,
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              backgroundColor: "#EDE9FE",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <Image
              source={KARUME_LOGO}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "600",
              letterSpacing: 0.4,
            }}
          >
            from Karume Labs
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};
