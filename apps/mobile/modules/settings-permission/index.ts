import { requireNativeModule } from "expo-modules-core";

interface SettingsPermissionInterface {
  isWriteSettingsGranted(): boolean;
  requestWriteSettings(): Promise<boolean>;
  isInstallAppsGranted(): boolean;
  requestInstallApps(): Promise<boolean>;
}

export default requireNativeModule<SettingsPermissionInterface>(
  "SettingsPermission",
);
