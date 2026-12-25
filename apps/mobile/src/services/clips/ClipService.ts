import * as MediaLibrary from "expo-media-library";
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

export const exportClip = async (params: {
  sourceUri: string;
  startSeconds: number;
  endSeconds: number;
  title: string;
  headers?: Record<string, string>;
}): Promise<ExportedClip> => {
  const { sourceUri, startSeconds, endSeconds, title, headers } = params;
  const path = await ClipExporter.export(
    sourceUri,
    Math.round(startSeconds * 1000),
    Math.round(endSeconds * 1000),
    fileNameFor(title, startSeconds),
    headers,
  );

  let galleryUri: string | undefined;
  try {
    // Gallery access is asked for in onboarding. Saving only checks it here,
    // so no system permission dialog opens in the player or in the clip list.
    const permission = await MediaLibrary.getPermissionsAsync(true);
    if (permission.granted) {
      const asset = await MediaLibrary.createAssetAsync(`file://${path}`);
      galleryUri = asset.uri;
    }
  } catch (_error) {}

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
// subtitle lines drawn in. The photo goes to the app's files folder and to the
// gallery when the permission allows it.
export const exportPhoto = async (params: {
  sourceUri: string;
  timeSeconds: number;
  title: string;
  options: PhotoSubtitleOptions;
  headers?: Record<string, string>;
}): Promise<ExportedClip> => {
  const { sourceUri, timeSeconds, title, options, headers } = params;
  const path = await ClipExporter.exportPhoto(
    sourceUri,
    Math.round(timeSeconds * 1000),
    `${fileNameFor(title, timeSeconds)}-photo`,
    JSON.stringify(options),
    headers,
  );

  let galleryUri: string | undefined;
  try {
    // Gallery access is asked for in onboarding. Saving only checks it here,
    // so no system permission dialog opens in the player or in the clip list.
    const permission = await MediaLibrary.getPermissionsAsync(true);
    if (permission.granted) {
      const asset = await MediaLibrary.createAssetAsync(`file://${path}`);
      galleryUri = asset.uri;
    }
  } catch (_error) {}

  return { path, galleryUri };
};

/**
 * Copies a file that Cue already made (a photo or a cut clip) to the phone
 * gallery. Returns the gallery asset URI, or undefined when the permission is
 * denied or the copy fails.
 */
export const saveFileToGallery = async (
  path: string,
): Promise<string | undefined> => {
  try {
    const permission = await MediaLibrary.getPermissionsAsync(true);
    if (!permission.granted) return undefined;
    const uri = path.startsWith("file://") ? path : `file://${path}`;
    const asset = await MediaLibrary.createAssetAsync(uri);
    return asset.uri;
  } catch (error) {
    console.error("Gallery save failed:", error);
    return undefined;
  }
};
