import { useCallback } from "react";
import type { PermissionSlideType } from "@/features/onboarding/components/PermissionSlide";
import { useOnboardingScreenStatePart3 } from "@/features/onboarding/components/use-onboarding-screen-state-part-3";
import { requestOnboardingPermission } from "@/features/onboarding/permissions";

export const useOnboardingScreenStatePart4 = () => {
  const useOnboardingScreenStatePart3Result = useOnboardingScreenStatePart3();
  const { colors, width, gutter } = useOnboardingScreenStatePart3Result;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePart3Result;
  const { keyRef, advancedStatus } = useOnboardingScreenStatePart3Result;
  const { advancedBlocking, advancedAnswered, firstSlideIndex } =
    useOnboardingScreenStatePart3Result;
  const { currentIndex, selectedTags, folderPath } =
    useOnboardingScreenStatePart3Result;
  const { folderPathRef, handleNextRef, busy } =
    useOnboardingScreenStatePart3Result;
  const { setBusy, lockedHint, setLockedHint } =
    useOnboardingScreenStatePart3Result;
  const { keyValid, setKeyValid, checkingKey } =
    useOnboardingScreenStatePart3Result;
  const { setCheckingKey, galleryAllowed, permissions } =
    useOnboardingScreenStatePart3Result;
  const { updateFolderPath, slides, refreshPermissions } =
    useOnboardingScreenStatePart3Result;
  const { onViewableItemsChanged, handleToggleTag, permissionGranted } =
    useOnboardingScreenStatePart3Result;
  const { currentSlideReady, swipePanResponder, handleFinishOnboarding } =
    useOnboardingScreenStatePart3Result;
  const requestPermission = useCallback(
    async (type: PermissionSlideType): Promise<boolean> => {
      await requestOnboardingPermission(type);
      const next = await refreshPermissions();
      if (type === "notifications") return next.notifications;
      if (type === "writeSettings") return next.writeSettings;
      if (type === "allFiles") return next.allFiles;
      if (type === "installApps") return next.installApps;
      return next.gallery;
    },
    [refreshPermissions],
  );

  // The single onboarding CTA. It does the step's own action and then moves
  // to the next step, so no step can be skipped with a second button.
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
    onViewableItemsChanged,
    handleToggleTag,
    permissionGranted,
    currentSlideReady,
    swipePanResponder,
    handleFinishOnboarding,
    requestPermission,
  };
};
