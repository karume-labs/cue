import type { DownloadCancelToken } from "@/features/updates/downloader";

interface UpdateServiceRuntime {
  cancelToken: DownloadCancelToken | null;
  activeDownload: Promise<void> | null;
  activeCheck: Promise<void> | null;
  installerOpened: boolean;
}

export const updateRuntime: UpdateServiceRuntime = {
  cancelToken: null,
  activeDownload: null,
  activeCheck: null,
  installerOpened: false,
};

export const takeInstallerOpened = (): boolean => {
  if (!updateRuntime.installerOpened) return false;
  updateRuntime.installerOpened = false;
  return true;
};

export const messageOf = (error: unknown): string =>
  error instanceof Error && error.message
    ? error.message
    : "The update could not be done. Try again later.";
