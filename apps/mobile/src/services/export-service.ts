import * as MediaLibrary from "expo-media-library/legacy";
import type { DownloadState } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { resolveDownloadFileUri } from "@/services/downloads/file-resolver";

// The album completed downloads are exported to in the device photo library.
export const CUE_ALBUM_NAME = "Cue";

export interface ExportResult {
  ok: boolean;
  message: string;
  /** True when the user must allow photo access in Settings. */
  openSettings?: boolean;
}

const exportDownload = async (downloadId: string): Promise<ExportResult> => {
  const download = useAppStore.getState().downloads[downloadId];
  if (!download) {
    return { ok: false, message: "Download not found." };
  }
  if (download.state !== "complete") {
    return { ok: false, message: "This download is not finished yet." };
  }

  const localUri = await resolveDownloadFileUri(download);
  if (!localUri) {
    return {
      ok: false,
      message: "The video file could not be located on this device.",
    };
  }

  // Gallery access is asked for only during onboarding. Here the saving only
  // checks it, so a missing grant never opens a system dialog mid-use.
  const permission = await MediaLibrary.getPermissionsAsync(true);
  if (!permission.granted) {
    return {
      ok: false,
      message:
        "Photo access is off. Turn it on in Settings or in onboarding, then try again.",
      openSettings: true,
    };
  }

  try {
    const asset = await MediaLibrary.createAssetAsync(localUri);
    // The asset is already in the gallery, so a failed album move must not
    // turn a successful save into an error.
    let albumSaved = true;
    try {
      await MediaLibrary.createAlbumAsync(CUE_ALBUM_NAME, asset, false);
    } catch (error) {
      console.warn("Album save failed:", error);
      albumSaved = false;
    }
    return {
      ok: true,
      message: albumSaved
        ? `Saved to the "${CUE_ALBUM_NAME}" album in your photo library.`
        : "Saved to your photo library.",
    };
  } catch (error) {
    console.error("Export failed:", error);
    return {
      ok: false,
      message: "Could not save the video to your photo library.",
    };
  }
};

const exportDownloads = async (
  downloads: DownloadState[],
): Promise<ExportResult[]> =>
  Promise.all(downloads.map((d) => exportDownload(d.id)));

export const ExportService = {
  exportDownload,
  exportDownloads,
};
