import {
  enableAdvancedSearch,
  retryAdvancedSearch,
} from "@/features/advanced-search/components/AdvancedSearchSlide";
import { useOnboardingScreenStatePart4 } from "@/features/onboarding/components/use-onboarding-screen-state-part-4";
import { setDefaultCueDirectory } from "@/services/storage-location";

export const useOnboardingScreenStatePart5 = () => {
  const useOnboardingScreenStatePart4Result = useOnboardingScreenStatePart4();
  const { colors, width, gutter } = useOnboardingScreenStatePart4Result;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePart4Result;
  const { keyRef, advancedStatus } = useOnboardingScreenStatePart4Result;
  const { advancedBlocking, advancedAnswered, firstSlideIndex } =
    useOnboardingScreenStatePart4Result;
  const { currentIndex, selectedTags, folderPath } =
    useOnboardingScreenStatePart4Result;
  const { folderPathRef, handleNextRef, busy } =
    useOnboardingScreenStatePart4Result;
  const { setBusy, lockedHint, setLockedHint } =
    useOnboardingScreenStatePart4Result;
  const { keyValid, setKeyValid, checkingKey } =
    useOnboardingScreenStatePart4Result;
  const { setCheckingKey, galleryAllowed, permissions } =
    useOnboardingScreenStatePart4Result;
  const { updateFolderPath, slides, onViewableItemsChanged } =
    useOnboardingScreenStatePart4Result;
  const { handleToggleTag, permissionGranted, currentSlideReady } =
    useOnboardingScreenStatePart4Result;
  const { swipePanResponder, handleFinishOnboarding, requestPermission } =
    useOnboardingScreenStatePart4Result;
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
        const defaultPath = await setDefaultCueDirectory();
        updateFolderPath(defaultPath);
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
    busy,
    lockedHint,
    keyValid,
    setKeyValid,
    checkingKey,
    setCheckingKey,
    galleryAllowed,
    permissions,
    updateFolderPath,
    slides,
    onViewableItemsChanged,
    handleToggleTag,
    permissionGranted,
    currentSlideReady,
    swipePanResponder,
    handleNext,
    currentSlide,
  };
};
