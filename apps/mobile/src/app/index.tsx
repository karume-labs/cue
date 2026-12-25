import * as MediaLibrary from "expo-media-library";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import {
  Bell,
  HardDrive,
  HardDriveDownload,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
} from "lucide-react-native";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  type FlatList,
  type GestureResponderEvent,
  PanResponder,
  type PanResponderGestureState,
  useWindowDimensions,
  View,
  type ViewToken,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageScroll } from "@/components/layout/PageScroll";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import AdvancedSearchSlide, {
  enableAdvancedSearch,
  retryAdvancedSearch,
} from "@/features/advanced-search/components/AdvancedSearchSlide";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import {
  FolderSelectionSlide,
  type FolderSelectionSlideHandle,
} from "@/features/onboarding/components/FolderSelectionSlide";
import {
  PermissionSlide,
  type PermissionSlideType,
  permissionActionLabel,
  permissionHint,
} from "@/features/onboarding/components/PermissionSlide";
import {
  TmdbKeySlide,
  type TmdbKeySlideHandle,
} from "@/features/onboarding/components/TmdbKeySlide";
import { WelcomeSlide } from "@/features/onboarding/components/WelcomeSlide";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/useThemeColors";
import {
  getCueDirectoryPath,
  setDefaultCueDirectory,
} from "@/services/StorageLocation";
import { saveTmdbKey } from "@/services/TmdbKeyStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import SettingsPermission from "~/modules/settings-permission";
import TorrentDaemon from "~/modules/torrent-daemon";

// Hello, the key, notifications, saving to the gallery, advanced search, then
// the other permissions the app uses later (files access, brightness, app
// installs). Each permission has its own step and asks only when its button is
// tapped.
type SlideType =
  | "welcome"
  | "tmdbKey"
  | "gallery"
  | "advancedSearch"
  | "storage"
  | "notifications"
  | "allFiles"
  | "brightness"
  | "installApps";

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  type: SlideType;
  icon: LucideIcon;
  permission?: PermissionSlideType;
}

// Index of the advanced search slide. A user who already answered that step
// starts right after it.
const ADVANCED_SLIDE_INDEX = 4;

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
    id: "notifications",
    title: "Stay in the loop.",
    description:
      "Allow Cue to send notifications when a bookmarked title gets a new release, a download finishes, or an update is ready.",
    type: "notifications",
    icon: Bell,
    permission: "notifications",
  },
  {
    id: "gallery",
    title: "Save clips and photos to your gallery.",
    description:
      "Allow Cue to save clips, photos and screenshots to a Cue album in your photo library, so you can share them from your phone.",
    type: "gallery",
    icon: HardDriveDownload,
    permission: "mediaLibrary",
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
    id: "allFiles",
    title: "Let Cue use your storage.",
    description:
      "Cue keeps downloads, clips and backups in one Cue folder so they survive an app uninstall.",
    type: "allFiles",
    icon: HardDrive,
    permission: "allFiles",
  },
  {
    id: "storage",
    title: "Where your files live.",
    description:
      "Cue saves downloads, clips and backups on this device. Pick a folder, and allow saving to your gallery so a clip can leave the app. You can change both later.",
    type: "storage",
    icon: HardDriveDownload,
  },
  {
    id: "brightness",
    title: "Adjust brightness in the player.",
    description:
      "Swipe the left edge of the video to change screen brightness, and the right edge to change volume. Android needs one permission for brightness.",
    type: "brightness",
    icon: Sun,
    permission: "writeSettings",
  },
  {
    id: "installApps",
    title: "Install updates from Cue.",
    description:
      "Cue downloads its updates and opens the Android install screen for you. Android needs your permission for app installs.",
    type: "installApps",
    icon: Smartphone,
    permission: "installApps",
  },
];

interface PaginatorDotProps {
  active: boolean;
}

// One dot per slide. Only the active dot is wide and bright, so a swipe can
// never light two dots at the same time.
const PaginatorDot: React.FC<PaginatorDotProps> = ({ active }) => {
  const primaryColor = useThemeColors().primary;
  return (
    <View
      style={{ backgroundColor: primaryColor, opacity: active ? 1 : 0.3 }}
      className={`h-2.5 rounded-md ${active ? "w-6" : "w-2.5"}`}
    />
  );
};

interface PermissionState {
  notifications: boolean;
  writeSettings: boolean;
  allFiles: boolean;
  installApps: boolean;
}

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
  const flatListRef = useRef<FlatList>(null);
  const keyRef = useRef<TmdbKeySlideHandle>(null);
  const folderRef = useRef<FolderSelectionSlideHandle>(null);
  // A step holds the pager until it is done: the one CTA finishes the step and
  // moves on, so a swipe can never skip the key, the model or a permission.
  const advancedStatus = useAdvancedSearchStore((state) => state.status);
  const advancedBlocking = advancedStatus === "DOWNLOADING";
  const advancedAnswered =
    advancedStatus === "READY" ||
    advancedStatus === "OPTED_OUT" ||
    advancedStatus === "DISABLED";
  const firstSlideIndex = advancedAnswered ? ADVANCED_SLIDE_INDEX + 1 : 0;
  const [currentIndex, setCurrentIndex] = useState(firstSlideIndex);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [folderPath, setFolderPath] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  const folderPathRef = useRef(folderPath);
  const previousIndexRef = useRef(firstSlideIndex);
  const permissionLockRef = useRef<number | null>(null);
  // A stable ref so the pan responder can call handleNext without it being a
  // dependency (handleNext is declared after the pan responder).
  const handleNextRef = useRef<() => void>(() => {});
  const [busy, setBusy] = useState(false);
  // True after a tap on Next while a step is still not ready: the button must
  // answer, so it points the user at the missing step.
  const [lockedHint, setLockedHint] = useState(false);
  const [keyValid, setKeyValid] = useState(false);
  const [checkingKey, setCheckingKey] = useState(false);
  // Saving to the gallery is offered here, but a "no" never blocks the way
  // forward: save asks again at the moment the user saves a clip.
  const [galleryAllowed, setGalleryAllowed] = useState(false);
  const [permissions, setPermissions] = useState<PermissionState>({
    notifications: false,
    writeSettings: false,
    allFiles: false,
    installApps: false,
  });
  const { completeOnboarding } = useOnboardingStore();

  const updateFolderPath = (path: string | null) => {
    folderPathRef.current = path;
    setFolderPath(path);
  };

  const slides = BASE_SLIDES;

  // Read every permission on mount and each time the app returns to the
  // foreground (after the user flips a switch on a system settings page).
  const refreshPermissions = useCallback(async () => {
    const [media, notifications] = await Promise.all([
      MediaLibrary.getPermissionsAsync(true).catch(() => null),
      Notifications.getPermissionsAsync().catch(() => null),
    ]);
    const gallery = media?.granted === true;
    const next: PermissionState = {
      notifications: notifications?.granted === true,
      writeSettings: SettingsPermission.isWriteSettingsGranted() === true,
      allFiles: TorrentDaemon.hasAllFilesAccess() === true,
      installApps: SettingsPermission.isInstallAppsGranted?.() === true,
    };
    setGalleryAllowed(gallery);
    setPermissions(next);
    return { ...next, gallery };
  }, []);

  useEffect(() => {
    void refreshPermissions();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshPermissions();
    });
    return () => subscription.remove();
  }, [refreshPermissions]);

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

  // Only finished steps let the pager move, so every step is done through the
  // one CTA that owns its action.
  const isSlideReady = (slide: OnboardingSlide): boolean => {
    if (slide.type === "tmdbKey") return keyValid;
    if (slide.type === "advancedSearch") return advancedAnswered;
    if (slide.permission) return permissionGranted(slide.permission);
    return true;
  };

  const currentSlideReady = isSlideReady(slides[currentIndex]);

  // On a locked slide the FlatList is locked. The pan responder intercepts
  // horizontal swipes so swiping forward triggers the same flow as Next. On
  // all other slides the FlatList scrolls natively.
  const swipePanResponder = useMemo(
    () =>
      PanResponder.create({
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
            flatListRef.current?.scrollToIndex({
              index: currentIndex - 1,
              animated: true,
            });
          } else if (gs.dx < -50) {
            handleNextRef.current();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentSlideReady, currentIndex],
  );

  const handleFinishOnboarding = async () => {
    // Ensure the Cue folder exists even if the user never picked one on the
    // storage slide. It never opens a settings page from here: files access
    // has its own slide.
    if (!folderPath && !getCueDirectoryPath()) {
      try {
        const defaultPath = await setDefaultCueDirectory(false);
        updateFolderPath(defaultPath);
      } catch (error) {
        console.error("Failed to create default Cue directory:", error);
      }
    }
    completeOnboarding(selectedTags);
    router.replace("/(tabs)/discover");
  };

  // Each permission is asked for by the one CTA. The result is read back so
  // the slide shows the granted state at once.
  const requestPermission = useCallback(
    async (type: PermissionSlideType): Promise<boolean> => {
      try {
        if (type === "notifications") {
          await Notifications.requestPermissionsAsync().catch(() => null);
        } else if (type === "writeSettings") {
          await SettingsPermission.requestWriteSettings().catch(() => false);
        } else if (type === "allFiles") {
          await TorrentDaemon.requestAllFilesAccess().catch(() => false);
        } else if (type === "installApps") {
          await SettingsPermission.requestInstallApps?.().catch(() => false);
        } else if (type === "mediaLibrary") {
          const media = await MediaLibrary.requestPermissionsAsync(true).catch(
            () => null,
          );
          return media?.granted === true;
        }
      } finally {
        // The state is refreshed below; the caller reads its own result.
      }
      const next = await refreshPermissions();
      if (type === "notifications") return next.notifications;
      if (type === "writeSettings") return next.writeSettings;
      if (type === "allFiles") return next.allFiles;
      if (type === "installApps") return next.installApps;
      return next.gallery;
    },
    [refreshPermissions],
  );

  const permissionGranted = (type: PermissionSlideType): boolean => {
    if (type === "notifications") return permissions.notifications;
    if (type === "writeSettings") return permissions.writeSettings;
    if (type === "allFiles") return permissions.allFiles;
    if (type === "installApps") return permissions.installApps;
    return galleryAllowed;
  };

  // The single onboarding CTA. It does the step's own action and then moves
  // to the next step, so no step can be skipped with a second button.
  const handleNext = async () => {
    if (busy) return;
    const slide = slides[currentIndex];
    setBusy(true);
    try {
      if (slide.type === "tmdbKey" && !keyValid) {
        const ok = await keyRef.current?.check();
        if (!ok) {
          setLockedHint(true);
          return;
        }
      } else if (slide.type === "advancedSearch") {
        if (advancedBlocking) {
          setLockedHint(true);
          return;
        }
        if (!advancedAnswered) {
          if (advancedStatus === "DOWNLOAD_FAILED") {
            retryAdvancedSearch();
          } else {
            await enableAdvancedSearch();
          }
          setLockedHint(false);
          return;
        }
      } else if (slide.permission) {
        if (!permissionGranted(slide.permission)) {
          const ok = await requestPermission(slide.permission);
          if (!ok) {
            setLockedHint(true);
            return;
          }
        }
      } else if (slide.type === "storage" && !folderPathRef.current) {
        const picked = await folderRef.current?.pick();
        if (picked) {
          updateFolderPath(picked);
        } else {
          const defaultPath = await setDefaultCueDirectory(false);
          updateFolderPath(defaultPath);
        }
      }

      setLockedHint(false);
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

  const currentSlide = slides[currentIndex];
  const hintText =
    currentSlide?.type === "tmdbKey"
      ? "Add a valid TMDB key first, then press the button again."
      : currentSlide?.type === "advancedSearch"
        ? "Wait for the download to finish, then press the button again."
        : currentSlide?.permission
          ? permissionHint(currentSlide.permission)
          : "Finish this step first, then press the button again.";

  const advancedPercent = Math.round(
    useAdvancedSearchStore((state) => state.progress) * 100,
  );
  let ctaLabel =
    currentIndex === slides.length - 1 ? "Let's go golfing" : "Next";
  if (currentSlide?.type === "welcome") {
    ctaLabel = "Get started";
  } else if (currentSlide?.type === "tmdbKey") {
    ctaLabel = checkingKey ? "Checking…" : keyValid ? "Continue" : "Check key";
  } else if (currentSlide?.type === "advancedSearch") {
    if (advancedBlocking) ctaLabel = `Downloading ${advancedPercent}%`;
    else if (advancedStatus === "DOWNLOAD_FAILED") ctaLabel = "Retry";
    else if (advancedAnswered) ctaLabel = "Continue";
    else ctaLabel = "Download";
  } else if (
    currentSlide?.permission &&
    !permissionGranted(currentSlide.permission)
  ) {
    ctaLabel = permissionActionLabel(currentSlide.permission);
  } else if (currentSlide?.type === "storage" && !folderPath) {
    ctaLabel = "Choose folder";
  }
  const ctaDisabled = busy || checkingKey || advancedBlocking;

  return (
    <View className="flex-1 bg-background" {...swipePanResponder.panHandlers}>
      {/* The Animated FlatList */}
      <Animated.FlatList
        ref={flatListRef}
        data={slides}
        extraData={{ permissions, galleryAllowed }}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={currentSlideReady}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        initialScrollIndex={firstSlideIndex}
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
                    <View className="rounded-md bg-primary/20 items-center justify-center size-20">
                      <item.icon size={40} color={colors.primary} />
                    </View>
                  </View>
                  <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                    {item.title}
                  </Text>
                  <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
                    {item.description}
                  </Text>
                  <TmdbKeySlide
                    ref={keyRef}
                    onCheckingChange={setCheckingKey}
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
                    <View className="rounded-md bg-primary/20 items-center justify-center size-20">
                      <item.icon size={40} color={colors.primary} />
                    </View>
                  </View>
                  <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                    {item.title}
                  </Text>
                  <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
                    {item.description}
                  </Text>
                  <FolderSelectionSlide
                    ref={folderRef}
                    onFolderSelected={updateFolderPath}
                  />

                  {/* Gallery access is explained here and asked for again
                      when a clip is saved. */}
                  <View className="mt-4 rounded-md border border-border/60 bg-card px-4 py-3">
                    <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                      Save clips to your gallery
                    </Text>
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">
                      {galleryAllowed
                        ? "Allowed. Clips go to a Cue album."
                        : "Not allowed. You can allow it later when you save a clip."}
                    </Text>
                  </View>
                </PageScroll>
              </View>
            );
          }
          if (item.permission) {
            const type = item.permission;
            return (
              <View style={{ width }} className="flex-1">
                <PageScroll
                  topPadding={insets.top + 24}
                  bottomPadding={bottomControlsHeight}
                  sidePadding={gutter + 12}
                >
                  <View className="items-center mb-4">
                    <View className="rounded-md bg-primary/20 items-center justify-center size-20">
                      <item.icon size={40} color={colors.primary} />
                    </View>
                  </View>
                  <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
                    {item.title}
                  </Text>
                  <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
                    {item.description}
                  </Text>
                  <PermissionSlide
                    type={type}
                    granted={permissionGranted(type)}
                  />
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
          {slides.map((slide, i) => (
            <PaginatorDot key={slide.id} active={i === currentIndex} />
          ))}
        </View>

        {/* Space is kept for the hint so the button does not jump. */}
        <View className="min-h-6 justify-center px-1">
          {lockedHint && (
            <Text
              className="text-[13px] leading-[18px] text-muted-foreground text-center"
              accessibilityLiveRegion="polite"
            >
              {hintText}
            </Text>
          )}
        </View>

        <Button
          className="w-full min-h-12 py-3 rounded-md"
          disabled={ctaDisabled}
          onPress={handleNext}
        >
          <Text
            className="font-bold text-[22px] leading-[28px] text-center text-primary-foreground"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {ctaLabel}
          </Text>
        </Button>
      </View>
    </View>
  );
};

export default OnboardingScreen;
