import { useEffect, useRef, useState } from "react";
import type { FlatList } from "react-native";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import {
  ADVANCED_SLIDE_INDEX,
  BASE_SLIDES,
  type PermissionState,
} from "@/features/onboarding/components/onboarding-slides";
import type { TmdbKeySlideHandle } from "@/features/onboarding/components/TmdbKeySlide";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";
import { getCueDirectoryPath } from "@/services/storage-location";
import { getTmdbKeySync, loadTmdbKey } from "@/services/tmdb-key-store";
import { useOnboardingStore } from "@/stores/onboarding-store";

export const useOnboardingScreenStatePart = () => {
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const { gutter } = useResponsive();
  const insets = useSafeAreaInsets();
  // The dots, the hint and the Next button stay on screen, so every slide pays
  // for them with this much room at the bottom of its scroll. Without it the
  // Check key button of the TMDB step sat under the Next button on a short
  // screen, and no scroll could reach it.
  const bottomControlsHeight = Math.max(insets.bottom, 24) + 16 + 64 + 24 + 56;
  const flatListRef = useRef<FlatList>(null);
  const keyRef = useRef<TmdbKeySlideHandle>(null);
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
  const keyEditedRef = useRef(false);
  const [keyValid, setKeyValidState] = useState(
    () => getTmdbKeySync().trim().length > 0,
  );
  const setKeyValid = (valid: boolean) => {
    if (!valid) keyEditedRef.current = true;
    setKeyValidState(valid);
  };
  // A saved key from the first onboarding pass stays valid when onboarding is
  // replayed, unless the user starts typing a new one.
  useEffect(() => {
    void loadTmdbKey()
      .then((key) => {
        if (!keyEditedRef.current && key?.trim()) setKeyValidState(true);
      })
      .catch(() => {});
  }, []);
  const [checkingKey, setCheckingKey] = useState(false);
  // A "no" on the gallery step never blocks the way forward. Saving later
  // only checks the grant and points to Settings or onboarding.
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
  return {
    colors,
    width,
    gutter,
    insets,
    bottomControlsHeight,
    flatListRef,
    keyRef,
    advancedStatus,
    advancedBlocking,
    advancedAnswered,
    firstSlideIndex,
    currentIndex,
    setCurrentIndex,
    selectedTags,
    setSelectedTags,
    folderPath,
    folderPathRef,
    previousIndexRef,
    permissionLockRef,
    handleNextRef,
    busy,
    setBusy,
    lockedHint,
    setLockedHint,
    keyValid,
    setKeyValid,
    checkingKey,
    setCheckingKey,
    galleryAllowed,
    setGalleryAllowed,
    permissions,
    setPermissions,
    completeOnboarding,
    updateFolderPath,
    slides,
  };
};
