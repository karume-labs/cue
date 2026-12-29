import type * as FileSystem from "expo-file-system/legacy";
import { writeResume } from "@/features/advanced-search/model/download-resume";
import * as runner from "@/features/advanced-search/model/download-runner";
import {
  MODEL_FILES,
  type ModelFileName,
} from "@/features/advanced-search/model/manifest";
import {
  deleteModelFiles,
  modelPresent,
  partialBytes,
  partialFile,
} from "@/features/advanced-search/model/paths";
import {
  dismissNotices,
  postFailed,
} from "@/features/advanced-search/notifications";
import {
  advancedSearchState,
  useAdvancedSearchStore,
} from "@/features/advanced-search/state";
import {
  canStartDownload,
  reconcileStatus,
} from "@/features/advanced-search/state-machine";

export class AdvancedSearchDownloader {
  running = false;
  cancelled = false;
  resumable: FileSystem.DownloadResumable | null = null;

  isRunning(): boolean {
    return this.running;
  }

  async start(): Promise<void> {
    if (this.running) return;
    const status = advancedSearchState().status;
    if (status === "READY" && modelPresent()) return;
    if (!canStartDownload(status) && status !== "DOWNLOADING") return;
    this.running = true;
    this.cancelled = false;
    try {
      await this.run();
    } finally {
      this.running = false;
      this.resumable = null;
    }
  }

  async cancel(): Promise<void> {
    this.cancelled = true;
    try {
      await this.resumable?.pauseAsync();
    } catch {
      // Already stopped.
    }
    this.resumable = null;
    for (const name of MODEL_FILES) {
      writeResume(name);
      const file = partialFile(name);
      try {
        if (file.exists) file.delete();
      } catch (error) {
        console.warn("[advanced-search] could not delete partial", name, error);
      }
    }
    await dismissNotices();
    useAdvancedSearchStore.getState().setStatus("DISABLED");
    useAdvancedSearchStore.getState().setProgress(0, 0);
  }

  fail(message: string): void {
    console.warn("[advanced-search] download failed:", message);
    useAdvancedSearchStore.getState().setError(message);
    void postFailed(message);
  }

  run(): Promise<void> {
    return runner.run(this);
  }

  downloadFile(
    name: ModelFileName,
    url: string,
    completedBytes: number,
    total: number,
  ): Promise<boolean> {
    return runner.downloadFile(this, name, url, completedBytes, total);
  }
}

export const advancedSearchDownloader = new AdvancedSearchDownloader();

/**
 * Makes the saved state agree with the disk on every launch, and picks the
 * download back up when it was interrupted.
 */
export const reconcileAdvancedSearch = async (): Promise<void> => {
  const store = useAdvancedSearchStore.getState();
  const result = reconcileStatus(store.status, {
    modelPresent: modelPresent(),
    partialBytes: partialBytes(),
  });
  if (result.status !== store.status) {
    store.setStatus(result.status);
  }
  if (store.status === "DISABLED" || store.status === "OPTED_OUT") {
    if (modelPresent()) deleteModelFiles();
    return;
  }
  if (store.status === "DOWNLOADING") {
    void advancedSearchDownloader.start();
  }
};
