import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import { startIndexing } from "@/features/advanced-search/index/indexer";
import {
  readResume,
  writeResume,
} from "@/features/advanced-search/model/download-resume";
import type { AdvancedSearchDownloader } from "@/features/advanced-search/model/downloader-types";
import { loadEmbedder } from "@/features/advanced-search/model/embedder";
import {
  MODEL_FILES,
  type ModelFileName,
  measureModelBytes,
  modelSource,
} from "@/features/advanced-search/model/manifest";
import {
  ensureModelDir,
  modelFile,
  modelPresent,
  partialBytes,
  partialFile,
} from "@/features/advanced-search/model/paths";
import {
  dismissNotices,
  postComplete,
  postProgress,
} from "@/features/advanced-search/notifications";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";

export const run = async (manager: AdvancedSearchDownloader): Promise<void> => {
  const source = modelSource();
  if (!source) {
    manager.fail("This build cannot run the model. Search still works.");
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
    if (manager.cancelled) return;
    const done = await manager.downloadFile(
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
    manager.fail("The download did not finish. Tap Retry to continue.");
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
};

export const downloadFile = async (
  manager: AdvancedSearchDownloader,
  name: ModelFileName,
  url: string,
  completedBytes: number,
  total: number,
): Promise<boolean> => {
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
  manager.resumable = resumable;

  try {
    const result = await resumable.downloadAsync();
    if (manager.cancelled) return false;
    if (!result) {
      manager.fail("The download stopped. Tap Retry to continue.");
      return false;
    }
    // The size is the integrity check: a truncated file is not a model.
    const size = new File(result.uri).size ?? 0;
    if (size <= 0) {
      manager.fail("The downloaded file is empty. Tap Retry.");
      return false;
    }
    const partialFileRef = new File(result.uri);
    partialFileRef.move(target);
    writeResume(name);
    return true;
  } catch (error) {
    if (manager.cancelled) return false;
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
    manager.fail(message);
    return false;
  }
};
