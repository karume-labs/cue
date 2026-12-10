import * as MediaLibrary from "expo-media-library";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { Bell, FolderOpen, Settings } from "lucide-react-native";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type FlatList,
  type GestureResponderEvent,
  PanResponder,
  type PanResponderGestureState,
  Platform,
  useWindowDimensions,
  View,
  type ViewToken,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnUI } from "react-native-worklets";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { FolderSelectionSlide } from "@/features/onboarding/components/FolderSelectionSlide";
import {
  PermissionSlide,
  type PermissionSlideType,
} from "@/features/onboarding/components/PermissionSlide";
import { TmdbKeySlide } from "@/features/onboarding/components/TmdbKeySlide";
import { WelcomeSlide } from "@/features/onboarding/components/WelcomeSlide";
import { useThemeColors } from "@/lib/useThemeColors";
import { requestNotificationPermissions } from "@/services/NotificationService";
import {
  getCueDirectoryPath,
  setDefaultCueDirectory,
} from "@/services/StorageLocation";
import { saveTmdbKey } from "@/services/TmdbKeyStore";
import { useOnboardingStore } from "@/stores/onboardingStore";

type SlideType = "welcome" | "tmdbKey" | "folder" | PermissionSlideType;

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  type: SlideType;
  icon: LucideIcon;
}

const BASE_SLIDES: OnboardingSlide[] = [
  {
    id: "welcome",
    title: "Welcome to Cue",
    description: "",
    type: "welcome",
    icon: Bell,
  },
  {
    id: "tmdbKey",
    title: "Add your TMDB key.",
    description:
      "Cue needs a free TMDB API key to load movie and show info. Get one at themoviedb.org, then paste it here. It is stored encrypted on this device.",
    type: "tmdbKey",
    icon: Settings,
  },
  {
    id: "folder",
    title: "Pick your storage folder.",
    description:
      "Choose where Cue stores your downloaded movies and backups. You can change this later in Settings.",
    type: "folder",
    icon: FolderOpen,
  },
  {
    id: "notifications",
    title: "Don't miss a release.",
    description:
      "Cue can let you know when a bookmarked movie gets a new 4K release, even when the app is closed.",
    type: "notifications",
    icon: Bell,
  },
  {
    id: "mediaLibrary",
    title: "Save your clips.",
    description: "Export puts your clips in a Cue album in your photo library.",
    type: "mediaLibrary",
    icon: FolderOpen,
  },
];

// WRITE_SETTINGS is an Android-only permission (granted from the system
// settings screen), so the slide only exists on Android.
const WRITE_SETTINGS_SLIDE: OnboardingSlide = {
  id: "writeSettings",
  title: "Own the playback experience.",
  description:
    "Swipe on the left edge of the screen to adjust brightness while streaming.",
  type: "writeSettings",
  icon: Settings,
};

interface PaginatorDotProps {
  index: number;
  scrollX: SharedValue<number>;
  width: number;
}

const PaginatorDot: React.FC<PaginatorDotProps> = ({
  index,
  scrollX,
  width,
}) => {
  const primaryColor = useThemeColors().primary;

  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];

    const dotWidth = interpolate(
      scrollX.value,
      inputRange,
      [10, 24, 10],
      Extrapolation.CLAMP,
    );

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.3, 1, 0.3],
      Extrapolation.CLAMP,
    );

    return {
      width: dotWidth,
      opacity,
    };
  });

  return (
    <Animated.View
      style={[dotStyle, { backgroundColor: primaryColor }]}
      className="h-2.5 rounded-full"
    />
  );
};

const OnboardingScreen: React.FC = () => {
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollX = useSharedValue(0);
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [folderPath, setFolderPath] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  const folderPathRef = useRef(folderPath);
  const previousIndexRef = useRef(0);
  const permissionLockRef = useRef<number | null>(null);
  // A stable ref so the pan responder can call handleNext without it being a
  // dependency (handleNext is declared after the pan responder).
  const handleNextRef = useRef<() => void>(() => {});
  const [busy, setBusy] = useState(false);
  // True after a tap on Next while a permission is still missing: the button
  // must answer, so it points the user at the grant button on the slide.
  const [lockedHint, setLockedHint] = useState(false);
  const [keyValid, setKeyValid] = useState(false);
  const [permissions, setPermissions] = useState<
    Record<PermissionSlideType, boolean>
  >({ notifications: false, writeSettings: false, mediaLibrary: false });
  const { completeOnboarding } = useOnboardingStore();

  const updateFolderPath = (path: string | null) => {
    folderPathRef.current = path;
    setFolderPath(path);
  };

  const slides = useMemo(
    () =>
      Platform.OS === "android"
        ? [...BASE_SLIDES, WRITE_SETTINGS_SLIDE]
        : BASE_SLIDES,
    [],
  );

  // Pre-check permissions on mount so an already-granted permission is
  // reflected right away (e.g. when replaying onboarding from Settings).
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Notifications.getPermissionsAsync();
        setPermissions((prev) => ({
          ...prev,
          notifications: status === "granted",
        }));
      } catch {
        // ignore
      }
      try {
        const media = await MediaLibrary.getPermissionsAsync(true);
        setPermissions((prev) => ({
          ...prev,
          mediaLibrary: media.granted,
        }));
      } catch {
        // ignore
      }
      if (Platform.OS === "android") {
        try {
          const SettingsPermission =
            require("~/modules/settings-permission").default;
          setPermissions((prev) => ({
            ...prev,
            writeSettings: SettingsPermission.isWriteSettingsGranted(),
          }));
        } catch {
          // ignore
        }
      }
    })();
  }, []);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (permissionLockRef.current !== null) return;
      if (
        viewableItems[0] &&
        viewableItems[0].index !== null &&
        viewableItems[0].index !== undefined
      ) {
        previousIndexRef.current = viewableItems[0].index;
        setCurrentIndex(viewableItems[0].index);
        setLockedHint(false);
      }
    },
  ).current;

  const handleToggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    );
  };

  // Permission slides require an explicit grant before the user can advance.
  // Welcome and folder slides are always ready (free scrolling).
  const isSlideReady = (slide: OnboardingSlide): boolean => {
    switch (slide.type) {
      case "tmdbKey":
        return keyValid;
      case "notifications":
        return permissions.notifications;
      case "writeSettings":
        // This grant sends the user out of the app, so it never blocks the
        // way forward: the slide offers the button, and Next moves on.
        return true;
      case "mediaLibrary":
        return permissions.mediaLibrary;
      default:
        return true;
    }
  };

  const currentSlideReady = isSlideReady(slides[currentIndex]);

  // On permission slides the FlatList is locked. The pan responder intercepts
  // horizontal swipes so swiping forward triggers the same permission flow as
  // pressing Next. On all other slides the FlatList scrolls natively.
  const swipePanResponder = useMemo(
    () =>
      PanResponder.create({
        // Only claim the gesture when the slide is locked (permission slide)
        // and the move is clearly horizontal.
        onMoveShouldSetPanResponder: (
          _: GestureResponderEvent,
          gs: PanResponderGestureState,
        ) =>
          !currentSlideReady &&
          Math.abs(gs.dx) > 10 &&
          Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderRelease: (
          _: GestureResponderEvent,
          gs: PanResponderGestureState,
        ) => {
          if (gs.dx > 50 && currentIndex > 0) {
            // Rightward swipe → go back.
            flatListRef.current?.scrollToIndex({
              index: currentIndex - 1,
              animated: true,
            });
          } else if (gs.dx < -50) {
            // Leftward swipe on a locked slide → trigger the permission flow,
            // same as pressing Next.
            handleNextRef.current();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentSlideReady, currentIndex],
  );

  const handleFinishOnboarding = async () => {
    // Ensure the Cue folder exists even if the user never picked one on the
    // welcome slide. Without this, no folder is persisted and features like
    // backup think no folder was ever chosen.
    if (!folderPath && !getCueDirectoryPath()) {
      try {
        const defaultPath = await setDefaultCueDirectory();
        updateFolderPath(defaultPath);
      } catch (error) {
        console.error("Failed to create default Cue directory:", error);
      }
    }
    completeOnboarding(selectedTags);
    router.replace("/(tabs)/discover");
  };

  // Opens the Android "modify system settings" screen and records the answer.
  // Only the "Go to settings" button on the slide calls this: the screen that
  // leaves the app never opens on its own.
  const requestWriteSettings = useCallback(async () => {
    permissionLockRef.current = currentIndex;
    const SettingsPermission = require("~/modules/settings-permission").default;
    // The system screen has no callback when the user backs out without
    // toggling, so race the native promise against a timeout. Without this the
    // flow could wait forever and leave every later tap ignored.
    const granted = await Promise.race([
      SettingsPermission.requestWriteSettings().catch(() => false),
      new Promise<boolean>((resolve) =>
        setTimeout(() => resolve(false), 120_000),
      ),
    ]);
    // Restore scroll position and snap dots back.
    flatListRef.current?.scrollToIndex({
      index: currentIndex,
      animated: false,
    });
    const lockedIndex = currentIndex;
    scheduleOnUI(() => {
      scrollX.value = lockedIndex * width;
    });
    permissionLockRef.current = null;
    setPermissions((prev) => ({ ...prev, writeSettings: granted }));
    return granted;
  }, [currentIndex, width, scrollX]);

  // Notifications and the photo library ask in place with a system dialog.
  // Both run only from a tap on the slide button, after the user has read it.
  const askNotifications = useCallback(async () => {
    permissionLockRef.current = currentIndex;
    const granted = await requestNotificationPermissions();
    // The system dialog can shift the FlatList, so put the slide back where it
    // was and snap the dots back with it.
    flatListRef.current?.scrollToIndex({
      index: currentIndex,
      animated: false,
    });
    const lockedIndex = currentIndex;
    scheduleOnUI(() => {
      scrollX.value = lockedIndex * width;
    });
    permissionLockRef.current = null;
    setPermissions((prev) => ({ ...prev, notifications: granted }));
    if (granted) setLockedHint(false);
    return granted;
  }, [currentIndex, width, scrollX]);

  const askMediaLibrary = useCallback(async () => {
    const media = await MediaLibrary.requestPermissionsAsync(true).catch(
      () => null,
    );
    const granted = media?.granted === true;
    setPermissions((prev) => ({ ...prev, mediaLibrary: granted }));
    if (granted) setLockedHint(false);
    return granted;
  }, []);

  // The single onboarding CTA. It moves the user forward and nothing else: each
  // permission slide has its own button that asks for its grant, so no system
  // screen opens without a tap made on purpose. On the folder slide Next
  // creates the default Cue folder when the user didn't pick one.
  const handleNext = async () => {
    if (busy) return;
    // A permission slide that is still waiting for its grant cannot move on.
    // Say so where the user is looking, instead of leaving the tap silent.
    const blocked =
      (slides[currentIndex].type === "notifications" &&
        !permissions.notifications) ||
      (slides[currentIndex].type === "mediaLibrary" &&
        !permissions.mediaLibrary);
    if (blocked) {
      setLockedHint(true);
      return;
    }
    setBusy(true);
    try {
      const slide = slides[currentIndex];
      if (slide.type === "tmdbKey" && !keyValid) {
        // The key must pass the TMDB check before the user can continue.
        return;
      }
      if (slide.type === "folder" && !folderPath) {
        const defaultPath = await setDefaultCueDirectory();
        updateFolderPath(defaultPath);
      }

      if (currentIndex < slides.length - 1) {
        flatListRef.current?.scrollToIndex({
          index: currentIndex + 1,
          animated: true,
        });
      } else {
        await handleFinishOnboarding();
      }
    } finally {
      setBusy(false);
    }
  };

  // Keep the ref in sync so the pan responder always calls the latest version.
  handleNextRef.current = handleNext;

  return (
    <View className="flex-1 bg-background" {...swipePanResponder.panHandlers}>
      {/* The Animated FlatList */}
      <Animated.FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={currentSlideReady}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        renderItem={({ item }) => {
          if (item.type === "welcome") {
            return (
              <View style={{ width }} className="flex-1">
                <WelcomeSlide
                  selectedTags={selectedTags}
                  onToggleTag={handleToggleTag}
                  topInset={insets.top}
                />
              </View>
            );
          }
          if (item.type === "tmdbKey") {
            return (
              <View
                style={{ width, paddingTop: insets.top + 24 }}
                className="flex-1 px-8"
              >
                <View className="items-center mb-4">
                  <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
                    <Settings size={40} color={colors.primary} />
                  </View>
                </View>
                <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                  {item.title}
                </Text>
                <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
                  {item.description}
                </Text>
                <TmdbKeySlide
                  onValidKey={async (key) => {
                    await saveTmdbKey(key);
                    setKeyValid(true);
                  }}
                />
              </View>
            );
          }
          if (item.type === "folder") {
            return (
              <View
                style={{ width, paddingTop: insets.top + 24 }}
                className="flex-1 px-8"
              >
                <View className="items-center mb-4">
                  <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
                    <FolderOpen size={40} color={colors.primary} />
                  </View>
                </View>
                <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                  {item.title}
                </Text>
                <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
                  {item.description}
                </Text>
                <FolderSelectionSlide onFolderSelected={updateFolderPath} />
              </View>
            );
          }
          const IconComponent = item.icon;
          return (
            <View
              style={{ width, paddingTop: insets.top + 24 }}
              className="flex-1 px-8"
            >
              <View className="items-center mb-4">
                <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
                  <IconComponent size={40} color={colors.primary} />
                </View>
              </View>
              <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                {item.title}
              </Text>
              <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
                {item.description}
              </Text>
              <PermissionSlide
                type={item.type}
                granted={permissions[item.type]}
                onRequest={
                  item.type === "notifications"
                    ? askNotifications
                    : item.type === "mediaLibrary"
                      ? askMediaLibrary
                      : requestWriteSettings
                }
              />
            </View>
          );
        }}
      />

      {/* Bottom Controls */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        className="px-8 w-full"
      >
        <View className="flex-row justify-center h-16 items-center gap-2">
          {slides.map((_, i) => (
            <PaginatorDot
              key={i.toString()}
              index={i}
              scrollX={scrollX}
              width={width}
            />
          ))}
        </View>

        {/* Space is kept for the hint so the button does not jump. */}
        <View className="min-h-6 justify-center px-1">
          {lockedHint && (
            <Text
              className="text-[13px] leading-[18px] text-muted-foreground text-center"
              accessibilityLiveRegion="polite"
            >
              Tap the button on this slide first, then press Next.
            </Text>
          )}
        </View>

        <Button
          className="w-full min-h-12 py-3 rounded-md"
          disabled={busy}
          onPress={handleNext}
        >
          <Text
            className="font-bold text-[22px] leading-[28px] text-center text-primary-foreground"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {currentIndex === slides.length - 1 ? "Let's go golfing" : "Next"}
          </Text>
        </Button>
      </View>
    </View>
  );
};

export default OnboardingScreen;
