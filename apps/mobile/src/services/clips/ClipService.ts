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
    const permission = await MediaLibrary.requestPermissionsAsync(false);
    if (permission.granted) {
      const asset = await MediaLibrary.createAssetAsync(`file://${path}`);
      galleryUri = asset.uri;
    }
  } catch (error) {
    console.info(`[clip] gallery save failed: ${String(error)}`);
  }

  return { path, galleryUri };
};
