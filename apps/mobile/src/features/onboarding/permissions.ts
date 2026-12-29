import * as MediaLibrary from "expo-media-library/legacy";
import * as Notifications from "expo-notifications";
import type { PermissionSlideType } from "@/features/onboarding/components/PermissionSlide";
import { onboardingRequestSettingsPermission } from "~/modules/settings-permission";
import TorrentDaemon from "~/modules/torrent-daemon";

/**
 * Onboarding only. Each slide's single button calls this to ask Android for
 * its permission. Normal app code must never import this module: it only
 * checks grants (for example `Notifications.getPermissionsAsync`) and points
 * the user to Settings or onboarding when a grant is missing.
 */
export const requestOnboardingPermission = async (
  type: PermissionSlideType,
): Promise<void> => {
  if (type === "notifications") {
    await Notifications.requestPermissionsAsync().catch(() => null);
    return;
  }
  if (type === "writeSettings" || type === "installApps") {
    await onboardingRequestSettingsPermission(type);
    return;
  }
  if (type === "allFiles") {
    await TorrentDaemon.onboardingRequestAllFilesAccess().catch(() => false);
    return;
  }
  if (type === "mediaLibrary") {
    await MediaLibrary.requestPermissionsAsync(true).catch(() => null);
  }
};
