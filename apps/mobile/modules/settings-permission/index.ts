import { requireNativeModule } from "expo-modules-core";

interface SettingsPermissionNative {
  isWriteSettingsGranted(): boolean;
  isInstallAppsGranted(): boolean;
  setImmersive(enabled: boolean): boolean;
  onboardingRequestWriteSettings(): Promise<boolean>;
  onboardingRequestInstallApps(): Promise<boolean>;
}

const native =
  requireNativeModule<SettingsPermissionNative>("SettingsPermission");

// Normal app code gets grant checks and display helpers only. The request
// methods are not on this object, so a screen cannot open a system permission
// page by mistake. Onboarding uses `onboardingRequestSettingsPermission`.
const SettingsPermission = {
  isWriteSettingsGranted: (): boolean =>
    native.isWriteSettingsGranted() === true,
  isInstallAppsGranted: (): boolean => native.isInstallAppsGranted?.() === true,
  setImmersive: (enabled: boolean): boolean =>
    native.setImmersive?.(enabled) ?? false,
};

export default SettingsPermission;

/**
 * Onboarding only: opens the Android permission page for "modify system
 * settings" or "install unknown apps" and resolves once the user is back.
 */
export const onboardingRequestSettingsPermission = (
  type: "writeSettings" | "installApps",
): Promise<boolean> => {
  if (type === "writeSettings") {
    return native.onboardingRequestWriteSettings().catch(() => false);
  }
  return (
    native.onboardingRequestInstallApps?.() ?? Promise.resolve(false)
  ).catch(() => false);
};
