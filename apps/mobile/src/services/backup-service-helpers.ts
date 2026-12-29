import Constants from "expo-constants";
import { storage } from "@/features/shared/store/storage";
import { APP_STORAGE_NAME } from "@/lib/constants";
import {
  getBackupsDirectoryPath,
  pickCueDirectory,
} from "@/services/storage-location";
import TorrentDaemon from "~/modules/torrent-daemon";

export const BACKUP_SCHEMA = 1;

export const BACKUP_FILE_NAME = "cue-backup.json";

export const ONBOARDING_STORAGE_KEY = "onboarding-storage";

export const ONBOARDED_KEY = "isOnboarded";

export const LAST_BACKUP_KEY = "lastBackupDate";

export const DAILY_BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export interface BackupResult {
  ok: boolean;
  text: string;
  /** True when the user closed a picker. Not a failure: nothing went wrong. */
  cancelled?: boolean;
}

export interface BackupFile {
  schema: number;
  appVersion: string;
  exportedAt: string;
  stores: Record<string, string>;
  isOnboarded: boolean;
}

export const collectBackup = (): BackupFile => ({
  schema: BACKUP_SCHEMA,
  appVersion: Constants.expoConfig?.version ?? "unknown",
  exportedAt: new Date().toISOString(),
  stores: {
    [APP_STORAGE_NAME]: storage.getString(APP_STORAGE_NAME) ?? "{}",
    [ONBOARDING_STORAGE_KEY]: storage.getString(ONBOARDING_STORAGE_KEY) ?? "{}",
  },
  isOnboarded: storage.getBoolean(ONBOARDED_KEY) ?? false,
});

export const getBackupDirectoryPath = (): string | null =>
  getBackupsDirectoryPath() ?? null;

export const pickBackupDirectory = async (): Promise<string | null> => {
  const cue = await pickCueDirectory();
  if (!cue) return null;
  return getBackupDirectoryPath();
};

export const writeBackupFile = async (
  backup: BackupFile,
  dirPath: string,
): Promise<void> => {
  const content = JSON.stringify(backup, null, 2);
  const ok = await TorrentDaemon.writeTextFile(
    `${dirPath}/${BACKUP_FILE_NAME}`,
    content,
  );
  if (!ok) {
    throw new Error("Could not write the backup file.");
  }
};

export const exportBackup = async (options?: {
  silent?: boolean;
}): Promise<BackupResult> => {
  let dirPath = getBackupDirectoryPath();
  if (!dirPath) {
    if (options?.silent) {
      return { ok: false, text: "No backup folder configured yet." };
    }
    dirPath = await pickBackupDirectory();
    if (!dirPath) {
      return {
        ok: false,
        text: "Folder selection cancelled.",
        cancelled: true,
      };
    }
  }

  try {
    await writeBackupFile(collectBackup(), dirPath);
    storage.set(LAST_BACKUP_KEY, new Date().toISOString());
    return {
      ok: true,
      text: options?.silent
        ? "Automatic backup updated."
        : `Backup saved as ${BACKUP_FILE_NAME}.`,
    };
  } catch (error) {
    // A failed silent backup must not show a red error screen during
    // onboarding; the status is visible in Settings > Backup instead.
    if (!options?.silent) console.error("Backup export failed:", error);
    return { ok: false, text: "Could not save the backup file." };
  }
};

export const runDailyBackupIfDue = async (): Promise<void> => {
  if (!getBackupDirectoryPath()) return;

  const last = storage.getString(LAST_BACKUP_KEY);
  if (last) {
    const elapsed = Date.now() - Date.parse(last);
    if (!Number.isNaN(elapsed) && elapsed < DAILY_BACKUP_INTERVAL_MS) return;
  }

  await exportBackup({ silent: true });
};
