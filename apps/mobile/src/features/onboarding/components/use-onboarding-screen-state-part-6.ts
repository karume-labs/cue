import {
  permissionActionLabel,
  permissionHint,
} from "@/features/onboarding/components/PermissionSlide";
import { useOnboardingScreenStatePart5 } from "@/features/onboarding/components/use-onboarding-screen-state-part-5";

export const useOnboardingScreenStatePart6 = () => {
  const useOnboardingScreenStatePart5Result = useOnboardingScreenStatePart5();
  const { colors, width, gutter } = useOnboardingScreenStatePart5Result;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePart5Result;
  const { keyRef, advancedStatus } = useOnboardingScreenStatePart5Result;
  const { advancedBlocking, advancedAnswered, firstSlideIndex } =
    useOnboardingScreenStatePart5Result;
  const { currentIndex, selectedTags } = useOnboardingScreenStatePart5Result;
  const { busy, lockedHint, keyValid } = useOnboardingScreenStatePart5Result;
  const { setKeyValid, checkingKey, setCheckingKey } =
    useOnboardingScreenStatePart5Result;
  const { galleryAllowed, permissions, updateFolderPath } =
    useOnboardingScreenStatePart5Result;
  const { slides, onViewableItemsChanged, handleToggleTag } =
    useOnboardingScreenStatePart5Result;
  const { permissionGranted, currentSlideReady, swipePanResponder } =
    useOnboardingScreenStatePart5Result;
  const { handleNext, currentSlide } = useOnboardingScreenStatePart5Result;
  const hintText =
    currentSlide?.type === "tmdbKey"
      ? "Add a valid TMDB key first, then press the button again."
      : currentSlide?.type === "advancedSearch"
        ? "Wait for the download to finish, then press the button again."
        : currentSlide?.permission
          ? permissionHint(currentSlide.permission)
          : "Finish this step first, then press the button again.";

  let ctaLabel =
    currentIndex === slides.length - 1 ? "Let's go golfing" : "Next";
  if (currentSlide?.type === "welcome") {
    ctaLabel = "Get started";
  } else if (currentSlide?.type === "tmdbKey") {
    ctaLabel = keyValid ? "Continue" : "Check key";
  } else if (currentSlide?.type === "advancedSearch") {
    if (advancedStatus === "DOWNLOAD_FAILED") ctaLabel = "Retry";
    else if (advancedAnswered) ctaLabel = "Continue";
    else ctaLabel = "Download";
  } else if (
    currentSlide?.permission &&
    !permissionGranted(currentSlide.permission)
  ) {
    ctaLabel = permissionActionLabel(currentSlide.permission);
  }
  return {
    colors,
    width,
    gutter,
    insets,
    bottomControlsHeight,
    flatListRef,
    keyRef,
    advancedBlocking,
    firstSlideIndex,
    currentIndex,
    selectedTags,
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
    hintText,
    ctaLabel,
  };
};
