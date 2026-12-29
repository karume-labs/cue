import type React from "react";
import { View } from "react-native";
import { useOnboardingScreenStatePart6 } from "@/features/onboarding/components/use-onboarding-screen-state-part-6";
import { useThemeColors } from "@/lib/use-theme-colors";

export type {
  OnboardingSlide,
  PermissionState,
  SlideType,
} from "@/features/onboarding/components/onboarding-slides";
export {
  ADVANCED_SLIDE_INDEX,
  BASE_SLIDES,
} from "@/features/onboarding/components/onboarding-slides";

export interface PaginatorDotProps {
  active: boolean;
}

// One dot per slide. Only the active dot is wide and bright, so a swipe can
// never light two dots at the same time.
export const PaginatorDot: React.FC<PaginatorDotProps> = ({ active }) => {
  const primaryColor = useThemeColors().primary;
  return (
    <View
      style={{ backgroundColor: primaryColor, opacity: active ? 1 : 0.3 }}
      className={`h-2.5 rounded-md ${active ? "w-6" : "w-2.5"}`}
    />
  );
};

export const OnboardingScreenState = () => {
  const useOnboardingScreenStatePart6Result = useOnboardingScreenStatePart6();
  const { colors, width, gutter } = useOnboardingScreenStatePart6Result;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePart6Result;
  const { keyRef, advancedBlocking } = useOnboardingScreenStatePart6Result;
  const { firstSlideIndex, currentIndex, selectedTags } =
    useOnboardingScreenStatePart6Result;
  const { busy, lockedHint, keyValid, setKeyValid } =
    useOnboardingScreenStatePart6Result;
  const { checkingKey, setCheckingKey, galleryAllowed } =
    useOnboardingScreenStatePart6Result;
  const { permissions, updateFolderPath, slides } =
    useOnboardingScreenStatePart6Result;
  const { onViewableItemsChanged, handleToggleTag, permissionGranted } =
    useOnboardingScreenStatePart6Result;
  const { currentSlideReady, swipePanResponder, handleNext } =
    useOnboardingScreenStatePart6Result;
  const { hintText, ctaLabel } = useOnboardingScreenStatePart6Result;
  const ctaDisabled = busy || checkingKey || advancedBlocking;
  return {
    bottomControlsHeight,
    colors,
    ctaDisabled,
    ctaLabel,
    currentIndex,
    currentSlideReady,
    firstSlideIndex,
    flatListRef,
    galleryAllowed,
    gutter,
    handleNext,
    handleToggleTag,
    hintText,
    insets,
    keyRef,
    keyValid,
    lockedHint,
    onViewableItemsChanged,
    permissionGranted,
    permissions,
    selectedTags,
    setCheckingKey,
    setKeyValid,
    slides,
    swipePanResponder,
    updateFolderPath,
    width,
  };
};

export const useOnboardingScreenState = OnboardingScreenState;
