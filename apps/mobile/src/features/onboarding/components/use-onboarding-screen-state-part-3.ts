import { useMemo } from "react";
import type {
  GestureResponderEvent,
  PanResponderGestureState,
} from "react-native";
import { PanResponder } from "react-native";
import type { OnboardingSlide } from "@/features/onboarding/components/onboarding-slides";
import { useOnboardingScreenStatePart2 } from "@/features/onboarding/components/use-onboarding-screen-state-part-2";
import { router } from "@/lib/navigation";
import {
  getCueDirectoryPath,
  setDefaultCueDirectory,
} from "@/services/storage-location";

export const useOnboardingScreenStatePart3 = () => {
  const useOnboardingScreenStatePart2Result = useOnboardingScreenStatePart2();
  const { colors, width, gutter } = useOnboardingScreenStatePart2Result;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePart2Result;
  const { keyRef, advancedStatus } = useOnboardingScreenStatePart2Result;
  const { advancedBlocking, advancedAnswered, firstSlideIndex } =
    useOnboardingScreenStatePart2Result;
  const { currentIndex, selectedTags, folderPath } =
    useOnboardingScreenStatePart2Result;
  const { folderPathRef, handleNextRef, busy } =
    useOnboardingScreenStatePart2Result;
  const { setBusy, lockedHint, setLockedHint } =
    useOnboardingScreenStatePart2Result;
  const { keyValid, setKeyValid, checkingKey } =
    useOnboardingScreenStatePart2Result;
  const { setCheckingKey, galleryAllowed, permissions } =
    useOnboardingScreenStatePart2Result;
  const { completeOnboarding, updateFolderPath, slides } =
    useOnboardingScreenStatePart2Result;
  const { refreshPermissions, onViewableItemsChanged, handleToggleTag } =
    useOnboardingScreenStatePart2Result;
  const { permissionGranted } = useOnboardingScreenStatePart2Result;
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
        const defaultPath = await setDefaultCueDirectory();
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
    selectedTags,
    folderPath,
    folderPathRef,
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
    permissions,
    updateFolderPath,
    slides,
    refreshPermissions,
    onViewableItemsChanged,
    handleToggleTag,
    permissionGranted,
    currentSlideReady,
    swipePanResponder,
    handleFinishOnboarding,
  };
};
