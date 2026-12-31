import { Directory, Paths } from "expo-file-system";
import { storage } from "@/features/shared/store/storage";
import TorrentDaemon from "~/modules/torrent-daemon";

// The user picks one "Cue" folder on shared/external storage. All app data
// lives in fixed subfolders so it survives uninstalls:
//   media/    downloaded movies and shows
//   moments/    saved video moments
//   photos/   saved photos
//   backups/  automatic library backups
//
// Folder creation goes through the native mkdirs call. It is idempotent, so
// folder checks cannot create renamed copies like "media (1)" or "backups (9)".

const CUE_DIR_PATH_KEY = "cueDirectoryPath";
const INTERNAL_DOWNLOADS_DIR = "downloads";
const INTERNAL_CUE_DIR = "Cue";

export const MEDIA_DIR_NAME = "media";
export const MOMENTS_DIR_NAME = "moments";
export const PHOTOS_DIR_NAME = "photos";
export const BACKUPS_DIR_NAME = "backups";

export const CUE_SUBDIRECTORIES = [
  MEDIA_DIR_NAME,
  MOMENTS_DIR_NAME,
  PHOTOS_DIR_NAME,
  BACKUPS_DIR_NAME,
] as const;

export const defaultDownloadsDir = (): Directory =>
  new Directory(Paths.document, INTERNAL_DOWNLOADS_DIR);

export const getCueDirectoryPath = (): string | undefined =>
  storage.getString(CUE_DIR_PATH_KEY);

export const getCueSubdirectoryPath = (name: string): string | undefined => {
  const cue = getCueDirectoryPath();
  return cue ? `${cue}/${name}` : undefined;
};

// Creates one subfolder under the Cue folder and returns its path. Native
// mkdirs does nothing when the folder already exists, so repeated calls never
// add duplicate folders.
export const ensureCueSubdirectory = async (
  name: string,
): Promise<string | undefined> => {
  const path = getCueSubdirectoryPath(name);
  if (!path) return undefined;
  try {
    await TorrentDaemon.createDirectory(path);
  } catch (error) {
    console.error(`Failed to create ${name}/ in the Cue folder:`, error);
  }
  return path;
};

export const ensureCueSubdirectories = async (): Promise<void> => {
  for (const name of CUE_SUBDIRECTORIES) {
    await ensureCueSubdirectory(name);
  }
};

// Persists the chosen folder as the Cue folder, creates every subfolder and
// hides the tree from the gallery so torrent files stay out of photos.
export const setCueDirectory = async (path: string): Promise<void> => {
  storage.set(CUE_DIR_PATH_KEY, path);
  await ensureCueSubdirectories();
  await hideCueFromGallery(path);
};

// The Cue folder holds downloads and app exports, not the user's photos.
// Without .nomedia the phone gallery lists torrent images and every video in
// media/ or moments/, and after an app update Android scans the tree again.
export const hideCueFromGallery = async (cuePath: string): Promise<void> => {
  const dirs = [
    cuePath,
    ...CUE_SUBDIRECTORIES.map((name) => `${cuePath}/${name}`),
  ];
  for (const dir of dirs) {
    await TorrentDaemon.hideFromGallery(dir).catch(() => {});
  }
};

// Creates or reuses "/storage/emulated/0/Cue" so it survives uninstall. On
// Android 11+ raw shared-storage access needs "All files access". That grant
// belongs to the onboarding all-files step, so this only uses an existing
// grant and never opens a settings page. Without it, use app-internal storage.
export const setDefaultCueDirectory = async (): Promise<string> => {
  const externalPath = await TorrentDaemon.createDefaultCueDirectory();
  if (externalPath) {
    await setCueDirectory(externalPath);
    return externalPath;
  }
  const cueDir = new Directory(Paths.document, INTERNAL_CUE_DIR);
  if (!cueDir.exists) {
    cueDir.create({ idempotent: true, intermediates: true });
  }
  const path = cueDir.uri.replace("file://", "");
  await setCueDirectory(path);
  return path;
};

export const getMediaDirectoryPath = (): string | undefined =>
  getCueSubdirectoryPath(MEDIA_DIR_NAME);

export const getMomentsDirectoryPath = (): string | undefined =>
  getCueSubdirectoryPath(MOMENTS_DIR_NAME);

export const getPhotosDirectoryPath = (): string | undefined =>
  getCueSubdirectoryPath(PHOTOS_DIR_NAME);

export const getBackupsDirectoryPath = (): string | undefined =>
  getCueSubdirectoryPath(BACKUPS_DIR_NAME);

// Directory the daemon writes into, as a `file://` Directory.
export const getDownloadsDirectory = (): Directory => {
  const mediaPath = getMediaDirectoryPath();
  if (mediaPath) return new Directory(`file://${mediaPath}`);
  const dir = defaultDownloadsDir();
  if (!dir.exists) dir.create({ idempotent: true, intermediates: true });
  return dir;
};

// Real filesystem path the daemon receives via `startDaemon(storagePath)`.
export const getDownloadsStoragePath = (): string =>
  getDownloadsDirectory().uri.replace("file://", "");

export const pickCueDirectory = async (): Promise<string | null> => {
  const result = await TorrentDaemon.pickStorageDirectory();
  const path = result?.path;
  if (!path) return null;
  await setCueDirectory(path);
  return path;
};
