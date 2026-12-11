import * as MediaLibrary from "expo-media-library";
import { useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import {
  FolderOpen,
  HardDriveDownload,
  Settings,
  Sparkles,
} from "lucide-react-native";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type FlatList,
  type GestureResponderEvent,
  PanResponder,
  type PanResponderGestureState,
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
import { PageScroll } from "@/components/layout/PageScroll";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import AdvancedSearchSlide from "@/features/advanced-search/components/AdvancedSearchSlide";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { FolderSelectionSlide } from "@/features/onboarding/components/FolderSelectionSlide";
import { TmdbKeySlide } from "@/features/onboarding/components/TmdbKeySlide";
import { WelcomeSlide } from "@/features/onboarding/components/WelcomeSlide";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/useThemeColors";
import {
  getCueDirectoryPath,
  setDefaultCueDirectory,
} from "@/services/StorageLocation";
import { saveTmdbKey } from "@/services/TmdbKeyStore";
import { useOnboardingStore } from "@/stores/onboardingStore";

// Three slides only: hello, the key, and where files go. Notifications and the
// brightness permission wait for the moment they are needed, or for Settings.
type SlideType = "welcome" | "tmdbKey" | "advancedSearch" | "storage";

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
    icon: Sparkles,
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
    id: "advancedSearch",
    title: "Search that understands you.",
    description:
      "Advanced search finds a title from a description, not only from its name. It runs on this phone, so it works offline.",
    type: "advancedSearch",
    icon: Sparkles,
  },
  {
    id: "storage",
    title: "Where your files live.",
    description:
      "Cue saves downloads, clips and backups on this device. Pick a folder, and allow saving to your gallery so a clip can leave the app. You can change both later.",
    type: "storage",
    icon: HardDriveDownload,
  },
];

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
  const { gutter } = useResponsive();
  const insets = useSafeAreaInsets();
  // The dots, the hint and the Next button stay on screen, so every slide pays
  // for them with this much room at the bottom of its scroll. Without it the
  // Check key button of the TMDB step sat under the Next button on a short
  // screen, and no scroll could reach it.
  const bottomControlsHeight = Math.max(insets.bottom, 24) + 16 + 64 + 24 + 56;
  const router = useRouter();
  const scrollX = useSharedValue(0);
  const flatListRef = useRef<FlatList>(null);
  // A download in progress holds the pager: the user cannot swipe away from a
  // step whose whole job is that download. Someone who already answered this
  // step (or finished it from a notification) starts after it.
  const advancedStatus = useAdvancedSearchStore((state) => state.status);
  const advancedBlocking = advancedStatus === "DOWNLOADING";
  const advancedAnswered =
    advancedStatus === "READY" ||
    advancedStatus === "OPTED_OUT" ||
    advancedStatus === "DISABLED";
  const [currentIndex, setCurrentIndex] = useState(advancedAnswered ? 3 : 0);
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
  // Saving to the gallery is offered here, but a "no" never blocks the way
  // forward: export asks again at the moment the user saves a clip.
  const [galleryAllowed, setGalleryAllowed] = useState(false);
  const { completeOnboarding } = useOnboardingStore();

  const updateFolderPath = (path: string | null) => {
    folderPathRef.current = path;
    setFolderPath(path);
  };

  const slides = BASE_SLIDES;

  // Pre-check the gallery permission on mount so an already-granted one shows
  // as granted (e.g. when replaying onboarding from Settings).
  useEffect(() => {
    MediaLibrary.getPermissionsAsync(true)
      .then((media) => setGalleryAllowed(media.granted))
      .catch(() => {});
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

  // Only the key blocks the way forward. Everything else can be skipped and
  // asked for later, where the user needs it.
  const isSlideReady = (slide: OnboardingSlide): boolean => {
    if (slide.type === "tmdbKey") return keyValid;
    if (slide.type === "advancedSearch") return !advancedBlocking;
    return true;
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

  // The gallery dialog. It runs from a tap on the slide button only, and a
  // refusal just leaves the toggle off.
  const askMediaLibrary = useCallback(async () => {
    const media = await MediaLibrary.requestPermissionsAsync(true).catch(
      () => null,
    );
    const granted = media?.granted === true;
    setGalleryAllowed(granted);
    if (granted) setLockedHint(false);
    return granted;
  }, []);

  // The single onboarding CTA. It moves the user forward and nothing else: each
  // permission slide has its own button that asks for its grant, so no system
  // screen opens without a tap made on purpose. On the folder slide Next
  // creates the default Cue folder when the user didn't pick one.
  const handleNext = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const slide = slides[currentIndex];
      if (slide.type === "tmdbKey" && !keyValid) {
        // The key must pass the TMDB check before the user can continue.
        setLockedHint(true);
        return;
      }
      if (slide.type === "storage" && !folderPath) {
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
        initialScrollIndex={advancedAnswered ? 3 : 0}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => {
          if (item.type === "welcome") {
            return (
              <View style={{ width }} className="flex-1">
                <WelcomeSlide
                  selectedTags={selectedTags}
                  onToggleTag={handleToggleTag}
                  topInset={insets.top}
                  bottomPadding={bottomControlsHeight}
                />
              </View>
            );
          }
          if (item.type === "tmdbKey") {
            return (
              <View style={{ width }} className="flex-1">
                <PageScroll
                  topPadding={insets.top + 24}
                  bottomPadding={bottomControlsHeight}
                  sidePadding={gutter + 12}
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
                </PageScroll>
              </View>
            );
          }
          if (item.type === "advancedSearch") {
            return (
              <View style={{ width }} className="flex-1">
                <AdvancedSearchSlide
                  onContinue={() => {
                    flatListRef.current?.scrollToIndex({
                      index: currentIndex + 1,
                      animated: true,
                    });
                  }}
                  topInset={insets.top}
                  bottomPadding={bottomControlsHeight}
                />
              </View>
            );
          }
          if (item.type === "storage") {
            return (
              <View style={{ width }} className="flex-1">
                <PageScroll
                  topPadding={insets.top + 24}
                  bottomPadding={bottomControlsHeight}
                  sidePadding={gutter + 12}
                >
                  <View className="items-center mb-4">
                    <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
                      <FolderOpen size={40} color={colors.primary} />
                    </View>
                  </View>
                  <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                    {item.title}
                  </Text>
                  <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
                    {item.description}
                  </Text>
                  <FolderSelectionSlide onFolderSelected={updateFolderPath} />

                  {/* The gallery grant, said plainly. A "no" is fine here and
                      the export asks again when a clip is saved. */}
                  <View className="mt-4 flex-row items-center justify-between rounded-xl border border-border/60 bg-card px-4 py-3">
                    <View className="flex-1 pr-3">
                      <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                        Save clips to your gallery
                      </Text>
                      <Text className="text-[13px] leading-[18px] text-muted-foreground">
                        {galleryAllowed
                          ? "Allowed. Clips go to a Cue album."
                          : "Optional. You can allow it when you save a clip."}
                      </Text>
                    </View>
                    <Button
                      variant={galleryAllowed ? "secondary" : "outline"}
                      size="sm"
                      className="min-h-9 rounded-md"
                      disabled={galleryAllowed}
                      onPress={askMediaLibrary}
                    >
                      <Text className="text-[13px] leading-[18px] font-bold">
                        {galleryAllowed ? "Allowed" : "Allow"}
                      </Text>
                    </Button>
                  </View>
                </PageScroll>
              </View>
            );
          }
          return null;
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
              Add a valid TMDB key on this slide first, then press Next.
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
