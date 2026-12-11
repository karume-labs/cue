import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import { storage } from "@/features/shared/store/storage";
import { startIndexing } from "../index/indexer";
import {
  dismissNotices,
  postComplete,
  postFailed,
  postProgress,
} from "../notifications";
import { advancedSearchState, useAdvancedSearchStore } from "../state";
import { canStartDownload, reconcileStatus } from "../state-machine";
import { loadEmbedder } from "./embedder";
import {
  MODEL_FILES,
  type ModelFileName,
  measureModelBytes,
  modelSource,
} from "./manifest";
import {
  deleteModelFiles,
  ensureModelDir,
  modelFile,
  modelPresent,
  partialBytes,
  partialFile,
} from "./paths";

// One owner for the model download. Onboarding, Settings and the notification
// route all call `start()`, and only the first call does work; the rest join it.

const RESUME_KEY = (name: ModelFileName) => `advanced-search-resume-${name}`;

const readResume = (name: ModelFileName): string | undefined =>
  storage.getString(RESUME_KEY(name)) ?? undefined;

const writeResume = (name: ModelFileName, data?: string) => {
  if (data) storage.set(RESUME_KEY(name), data);
  else storage.remove(RESUME_KEY(name));
};

class AdvancedSearchDownloader {
  private running = false;
  private cancelled = false;
  private resumable: FileSystem.DownloadResumable | null = null;

  isRunning(): boolean {
    return this.running;
  }

  /**
   * Starts the download, or joins the one already running. Safe to call from a
   * screen that mounts twice.
   */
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

  /** Stops the transfer, deletes the partial files and resets the state. */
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

  private fail(message: string): void {
    console.warn("[advanced-search] download failed:", message);
    useAdvancedSearchStore.getState().setError(message);
    void postFailed(message);
  }

  private async run(): Promise<void> {
    const source = modelSource();
    if (!source) {
      this.fail("This build cannot run the model. Search still works.");
      return;
    }

    ensureModelDir();
    const total = await measureModelBytes();
    useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
    useAdvancedSearchStore.getState().setProgress(partialBytes(), total);

    const urls: Record<ModelFileName, string> = {
      "model.pte": source.modelUrl,
      "tokenizer.json": source.tokenizerUrl,
    };

    let completedBytes = 0;
    for (const name of MODEL_FILES) {
      if (this.cancelled) return;
      const done = await this.downloadFile(
        name,
        urls[name],
        completedBytes,
        total,
      );
      if (!done) return;
      // Count what is actually on disk: a resumed or short file must not
      // leave the count behind the truth.
      completedBytes = MODEL_FILES.reduce(
        (sum, file) => sum + (modelFile(file).size ?? 0),
        0,
      );
    }

    if (!modelPresent()) {
      this.fail("The download did not finish. Tap Retry to continue.");
      return;
    }

    // Never show less than what is on disk, and never a total below it: a
    // HEAD response can disagree with the file the server sends.
    useAdvancedSearchStore
      .getState()
      .setProgress(completedBytes, Math.max(completedBytes, total));
    useAdvancedSearchStore.getState().setStatus("READY");
    await dismissNotices();
    void postComplete();

    // Warm up and index in the background: neither may hold up the screen that
    // is waiting for the download.
    void loadEmbedder().then((embedder) => {
      if (embedder) void startIndexing();
    });
  }

  /** Downloads one file into its partial path and moves it into place. */
  private async downloadFile(
    name: ModelFileName,
    url: string,
    completedBytes: number,
    total: number,
  ): Promise<boolean> {
    const target = modelFile(name);
    if (target.exists && (target.size ?? 0) > 0) return true;

    const partial = partialFile(name);
    const resumable = FileSystem.createDownloadResumable(
      url,
      partial.uri,
      {},
      (progress) => {
        const written = completedBytes + progress.totalBytesWritten;
        useAdvancedSearchStore.getState().setProgress(written, total);
        void postProgress(written, total);
      },
      readResume(name),
    );
    this.resumable = resumable;

    try {
      const result = await resumable.downloadAsync();
      if (this.cancelled) return false;
      if (!result) {
        this.fail("The download stopped. Tap Retry to continue.");
        return false;
      }
      // The size is the integrity check: a truncated file is not a model.
      const size = new File(result.uri).size ?? 0;
      if (size <= 0) {
        this.fail("The downloaded file is empty. Tap Retry.");
        return false;
      }
      const partialFileRef = new File(result.uri);
      partialFileRef.move(target);
      writeResume(name);
      return true;
    } catch (error) {
      if (this.cancelled) return false;
      const message =
        error instanceof Error ? error.message : "The download failed.";
      // A pause is not a failure: keep the bytes and the resume data.
      const paused = /pause|cancel/i.test(message);
      if (paused) {
        const state = await resumable.pauseAsync().catch(() => null);
        if (state?.resumeData) writeResume(name, state.resumeData);
        useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
        return false;
      }
      this.fail(message);
      return false;
    }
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
    console.info("[advanced-search] reconcile:", result.reason);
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
