import * as MediaLibrary from "expo-media-library/legacy";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useRef } from "react";
import type { ListViewToken } from "react-native";
import { AppState } from "react-native";
import type { PermissionState } from "@/features/onboarding/components/onboarding-slides";
import type { PermissionSlideType } from "@/features/onboarding/components/PermissionSlide";
import { useOnboardingScreenStatePart } from "@/features/onboarding/components/use-onboarding-screen-state-part";
import SettingsPermission from "~/modules/settings-permission";
import TorrentDaemon from "~/modules/torrent-daemon";

export const useOnboardingScreenStatePart2 = () => {
  const useOnboardingScreenStatePartResult = useOnboardingScreenStatePart();
  const { colors, width, gutter } = useOnboardingScreenStatePartResult;
  const { insets, bottomControlsHeight, flatListRef } =
    useOnboardingScreenStatePartResult;
  const { keyRef, advancedStatus } = useOnboardingScreenStatePartResult;
  const { advancedBlocking, advancedAnswered, firstSlideIndex } =
    useOnboardingScreenStatePartResult;
  const { currentIndex, setCurrentIndex, selectedTags } =
    useOnboardingScreenStatePartResult;
  const { setSelectedTags, folderPath, folderPathRef } =
    useOnboardingScreenStatePartResult;
  const { previousIndexRef, permissionLockRef, handleNextRef } =
    useOnboardingScreenStatePartResult;
  const { busy, setBusy, lockedHint } = useOnboardingScreenStatePartResult;
  const { setLockedHint, keyValid, setKeyValid } =
    useOnboardingScreenStatePartResult;
  const { checkingKey, setCheckingKey, galleryAllowed } =
    useOnboardingScreenStatePartResult;
  const { setGalleryAllowed, permissions, setPermissions } =
    useOnboardingScreenStatePartResult;
  const { completeOnboarding, updateFolderPath, slides } =
    useOnboardingScreenStatePartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
    ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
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

  const permissionGranted = (type: PermissionSlideType): boolean => {
    if (type === "notifications") return permissions.notifications;
    if (type === "writeSettings") return permissions.writeSettings;
    if (type === "allFiles") return permissions.allFiles;
    if (type === "installApps") return permissions.installApps;
    return galleryAllowed;
  };

  // Only finished steps let the pager move, so every step is done through the
  // one CTA that owns its action.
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
    completeOnboarding,
    updateFolderPath,
    slides,
    refreshPermissions,
    onViewableItemsChanged,
    handleToggleTag,
    permissionGranted,
  };
};
