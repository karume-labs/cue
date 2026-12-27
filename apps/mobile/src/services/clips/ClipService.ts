import { Directory, File, Paths } from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { Platform } from "react-native";
import {
  CLIPS_DIR_NAME,
  ensureCueSubdirectory,
  getClipsDirectoryPath,
  getPhotosDirectoryPath,
  PHOTOS_DIR_NAME,
} from "@/services/StorageLocation";
import ClipExporter from "~/modules/clip-exporter";

// Cuts a clip from the video that is playing and saves it to the gallery.
// The native side copies the streams without re-encoding, so it is fast and
// keeps the original quality. (G1)
export interface ExportedClip {
  /** Path inside the app's files folder (always set). */
  path: string;
  /** Gallery asset URI when the save succeeded. */
  galleryUri?: string;
}

const fileNameFor = (title: string, startSeconds: number): string => {
  const stamp = Math.floor(startSeconds);
  const clean = title
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${clean || "clip"}-${stamp}`;
};

// Android 13+ lets an app add its own media to the shared gallery without a
// runtime permission. Older Android and iOS need the write grant first.
const needsWriteGrant = (): boolean =>
  Platform.OS !== "android" || Number(Platform.Version) < 33;

// Checks the gallery grant, and asks for it when the save needs it. This is
// the only normal-app place allowed to prompt for gallery access: the user
// just asked to save a clip or photo, so that is the right moment.
const ensureGalleryAccess = async (): Promise<boolean> => {
  if (!needsWriteGrant()) return true;
  const current = await MediaLibrary.getPermissionsAsync(true);
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await MediaLibrary.requestPermissionsAsync(true);
  return requested.granted;
};

const copyToGallery = async (path: string): Promise<string | undefined> => {
  const allowed = await ensureGalleryAccess();
  if (!allowed) return undefined;
  const uri = path.startsWith("file://") ? path : `file://${path}`;
  const asset = await MediaLibrary.createAssetAsync(uri);
  return asset.uri;
};

/** Deletes a clip or photo file in Cue storage. It never throws. */
export const deleteClipFile = (path?: string): void => {
  if (!path) return;
  try {
    const uri = path.startsWith("file://") ? path : `file://${path}`;
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Could not delete clip file:", error);
  }
};

const FRAMES_DIR_NAME = "frames";

// Both stored paths and File.uri values must compare equal, however each one
// spells the file:// prefix or encodes spaces.
const assetKey = (path?: string): string => {
  if (!path) return "";
  const raw = path.startsWith("file://") ? path.slice("file://".length) : path;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

const removeUnreferencedFiles = (
  dir: Directory,
  referenced: Set<string>,
): void => {
  try {
    if (!dir.exists) return;
    for (const entry of dir.list()) {
      if (!(entry instanceof File)) continue;
      if (referenced.has(assetKey(entry.uri))) continue;
      try {
        entry.delete();
      } catch (error) {
        console.warn("Could not delete orphan clip file:", error);
      }
    }
  } catch (error) {
    console.warn("Could not scan clip folder:", error);
  }
};

/**
 * Removes clip, photo and frame files with no clip that points at them. Old
 * builds deleted a clip without its files, and old frames stayed in app
 * storage after their clips were gone.
 */
export const cleanupOrphanClipFiles = (
  clips: { path?: string; frameUri?: string }[],
): void => {
  const referenced = new Set<string>();
  for (const clip of clips) {
    if (clip.path) referenced.add(assetKey(clip.path));
    if (clip.frameUri) referenced.add(assetKey(clip.frameUri));
  }
  const clipsPath = getClipsDirectoryPath();
  if (clipsPath) {
    const uri = clipsPath.startsWith("file://")
      ? clipsPath
      : `file://${clipsPath}`;
    removeUnreferencedFiles(new Directory(uri), referenced);
  }
  const photosPath = getPhotosDirectoryPath();
  if (photosPath) {
    const uri = photosPath.startsWith("file://")
      ? photosPath
      : `file://${photosPath}`;
    removeUnreferencedFiles(new Directory(uri), referenced);
  }
  removeUnreferencedFiles(
    new Directory(Paths.document, FRAMES_DIR_NAME),
    referenced,
  );
};

export const exportClip = async (params: {
  sourceUri: string;
  startSeconds: number;
  endSeconds: number;
  title: string;
  headers?: Record<string, string>;
}): Promise<ExportedClip> => {
  const { sourceUri, startSeconds, endSeconds, title, headers } = params;
  const clipsDir = await ensureCueSubdirectory(CLIPS_DIR_NAME);
  const path = await ClipExporter.export(
    sourceUri,
    Math.round(startSeconds * 1000),
    Math.round(endSeconds * 1000),
    fileNameFor(title, startSeconds),
    headers,
    clipsDir,
  );

  let galleryUri: string | undefined;
  try {
    galleryUri = await copyToGallery(path);
  } catch (error) {
    console.warn("Gallery save failed:", error);
  }

  return { path, galleryUri };
};

export interface PhotoSubtitleOptions {
  /** The subtitle lines to draw, top to bottom. */
  lines: string[];
  /** Same scale as the player's subtitle size setting (12-48). */
  fontSize: number;
  /** Hex colour like "#FFFFFF". */
  color: string;
  /** 0 to 1; 0 draws no box behind the line. */
  backgroundOpacity: number;
  /** Percent of the picture height, from the bottom edge. */
  position: number;
}

// Saves one frame as a photo with the Cue and Karume Labs logos and the chosen
// subtitle lines drawn in. The photo goes to the Cue photos/ folder and to the
// gallery when access is granted.
export const exportPhoto = async (params: {
  sourceUri: string;
  timeSeconds: number;
  title: string;
  options: PhotoSubtitleOptions;
  headers?: Record<string, string>;
}): Promise<ExportedClip> => {
  const { sourceUri, timeSeconds, title, options, headers } = params;
  const photosDir = await ensureCueSubdirectory(PHOTOS_DIR_NAME);
  const path = await ClipExporter.exportPhoto(
    sourceUri,
    Math.round(timeSeconds * 1000),
    `${fileNameFor(title, timeSeconds)}-photo`,
    JSON.stringify(options),
    headers,
    photosDir,
  );

  let galleryUri: string | undefined;
  try {
    galleryUri = await copyToGallery(path);
  } catch (error) {
    console.warn("Gallery save failed:", error);
  }

  return { path, galleryUri };
};

/**
 * Copies a file that Cue already made (a photo or a cut clip) to the phone
 * gallery. Returns the gallery asset URI, or undefined when access is denied
 * or the copy fails.
 */
export const saveFileToGallery = async (
  path: string,
): Promise<string | undefined> => {
  try {
    return await copyToGallery(path);
  } catch (error) {
    console.error("Gallery save failed:", error);
    return undefined;
  }
};
