import { Directory, File, Paths } from "expo-file-system";
import {
  getMomentsDirectoryPath,
  getPhotosDirectoryPath,
} from "@/services/storage-location";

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
        console.warn("Could not delete orphan moment file:", error);
      }
    }
  } catch (error) {
    console.warn("Could not scan moment folder:", error);
  }
};

/** Deletes a moment or photo file in Cue storage. It never throws. */
export const deleteMomentFile = (path?: string): void => {
  if (!path) return;
  try {
    const uri = path.startsWith("file://") ? path : `file://${path}`;
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Could not delete moment file:", error);
  }
};

/**
 * Removes moment, photo and frame files with no moment that points at them. Old
 * builds deleted a moment without its files, and old frames stayed in app
 * storage after their moments were gone.
 */
export const cleanupOrphanMomentFiles = (
  moments: { path?: string; frameUri?: string }[],
): void => {
  const referenced = new Set<string>();
  for (const moment of moments) {
    if (moment.path) referenced.add(assetKey(moment.path));
    if (moment.frameUri) referenced.add(assetKey(moment.frameUri));
  }
  const momentsPath = getMomentsDirectoryPath();
  if (momentsPath) {
    const uri = momentsPath.startsWith("file://")
      ? momentsPath
      : `file://${momentsPath}`;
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
