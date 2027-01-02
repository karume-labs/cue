import {
  clearResumeRecord,
  type DownloadCancelToken,
  downloadApk,
  updateFilePath,
} from "@/features/updates/downloader";
import { formatSize } from "@/features/updates/manifest";
import {
  clearUpdateDownloadNotice,
  updateDownloadNotice,
} from "@/features/updates/progress-notification";
import { messageOf, updateRuntime } from "@/features/updates/service-helpers";
import { setUpdatesState, useUpdatesStore } from "@/features/updates/store";
import { DownloadRate } from "@/lib/download-rate";
import { etaSeconds, formatEta } from "@/lib/format";

export const startDownload = (): Promise<void> => {
  if (updateRuntime.activeDownload) return updateRuntime.activeDownload;
  const { manifest, apkKey } = useUpdatesStore.getState();
  const apk = manifest && apkKey ? manifest.apks[apkKey] : undefined;
  if (!manifest || !apkKey || !apk) return Promise.resolve();
  const path = updateFilePath(manifest.versionCode, apkKey);
  const token: DownloadCancelToken = { cancelled: false };
  updateRuntime.cancelToken = token;
  setUpdatesState({
    phase: "downloading",
    error: null,
    progress: 0,
    speed: 0,
  });
  const run = (async () => {
    let lastNotice = 0;
    let lastProgress = 0;
    const rate = new DownloadRate();
    try {
      const uri = await downloadApk(
        apk.url,
        path,
        (fraction, written, total) => {
          const clamped = Math.min(1, Math.max(0, fraction));
          const now = Date.now();
          const speed = rate.observe(written, now);
          // A fast local download can fire many progress ticks in one frame.
          // Updating the store on every tick floods React and can crash it.
          if (now - lastProgress >= 500 || clamped === 1) {
            lastProgress = now;
            setUpdatesState({ progress: clamped, speed });
          }
          // Status bar progress while Cue is in the background, at most one
          // update a second.
          if (now - lastNotice >= 1000) {
            lastNotice = now;
            const totalBytes = total || apk.size;
            const eta = etaSeconds(clamped, totalBytes, speed);
            const etaText = eta != null ? formatEta(eta) : "";
            void updateDownloadNotice(
              clamped * 100,
              manifest.version,
              `${formatSize(written)} of ${formatSize(totalBytes)}${etaText ? ` · ${etaText}` : ""}`,
            );
          }
        },
        token,
      );
      void clearUpdateDownloadNotice();
      // A download that ran while the sheet was closed brings the sheet back:
      // the update is ready, so the app says so. For a hard block the
      // full-screen gate shows the install step instead.
      setUpdatesState({
        phase: "ready",
        downloadedPath: uri,
        progress: 1,
        speed: 0,
        visible: true,
      });
    } catch (error) {
      void clearUpdateDownloadNotice();
      if (token.cancelled) {
        // Cancel and Skip stop the request on purpose: no error is left over.
        setUpdatesState({
          phase: "available",
          error: null,
          progress: 0,
          speed: 0,
        });
      } else {
        setUpdatesState({
          phase: "available",
          error: messageOf(error),
          speed: 0,
        });
      }
    } finally {
      if (updateRuntime.cancelToken === token) updateRuntime.cancelToken = null;
      updateRuntime.activeDownload = null;
    }
  })();
  updateRuntime.activeDownload = run;
  return run;
};

export const cancelDownload = (): void => {
  if (updateRuntime.cancelToken) {
    updateRuntime.cancelToken.cancelled = true;
    updateRuntime.cancelToken.stop?.();
  }
  void clearUpdateDownloadNotice();
  void clearResumeRecord();
  setUpdatesState({ phase: "available", progress: 0, speed: 0, error: null });
};
