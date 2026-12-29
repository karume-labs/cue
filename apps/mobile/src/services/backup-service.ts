import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { storage } from "@/features/shared/store/storage";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { APP_STORAGE_NAME } from "@/lib/constants";
import {
  BACKUP_SCHEMA,
  type BackupFile,
  BackupResult,
  exportBackup,
  getBackupDirectoryPath,
  LAST_BACKUP_KEY,
  ONBOARDED_KEY,
  ONBOARDING_STORAGE_KEY,
  pickBackupDirectory,
  runDailyBackupIfDue,
} from "@/services/backup-service-helpers";
import { useOnboardingStore } from "@/stores/onboarding-store";

export {
  BackupResult,
  exportBackup,
  getBackupDirectoryPath,
  pickBackupDirectory,
  runDailyBackupIfDue,
};

// Exports/imports the persisted app state (bookmarks, watch history, download
// metadata, settings, onboarding) as a single JSON file. Backups are written to
// the `backups/` subfolder of the Cue folder on shared storage so they survive
// uninstalls and device switches. Actual video files are NOT included -
// re-download or keep them on shared storage yourself.
//
// Once a Cue folder is chosen it is persisted in MMKV and the export runs
// automatically (silently) roughly once per day, always overwriting the same
// `cue-backup.json` file so the previous backup is replaced.

export const getLastBackupDate = (): string | null =>
  storage.getString(LAST_BACKUP_KEY) ?? null;

export const importBackup = async (): Promise<BackupResult> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) {
    return { ok: false, text: "Import cancelled.", cancelled: true };
  }

  try {
    const contents = await new File(result.assets[0].uri).text();
    const backup = JSON.parse(contents) as BackupFile;

    if (backup.schema !== BACKUP_SCHEMA || !backup.stores) {
      return { ok: false, text: "This file is not a valid Cue backup." };
    }

    storage.set(APP_STORAGE_NAME, backup.stores[APP_STORAGE_NAME] ?? "{}");
    storage.set(
      ONBOARDING_STORAGE_KEY,
      backup.stores[ONBOARDING_STORAGE_KEY] ?? "{}",
    );
    if (typeof backup.isOnboarded === "boolean") {
      storage.set(ONBOARDED_KEY, backup.isOnboarded);
    }

    await useAppStore.persist.rehydrate();
    await useOnboardingStore.persist.rehydrate();

    return {
      ok: true,
      text: "Backup restored. Restart the app for changes to fully apply.",
    };
  } catch (error) {
    console.error("Backup import failed:", error);
    return { ok: false, text: "Could not restore this backup." };
  }
};

export const BackupService = {
  exportBackup,
  importBackup,
  runDailyBackupIfDue,
  pickBackupDirectory,
  getBackupDirectoryPath,
  getLastBackupDate,
};
