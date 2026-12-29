import type { AdvancedSearchStatus } from "@/features/advanced-search/state";

// Pure rules for the Advanced search state machine. Kept apart from the store
// so they can be tested without a device, and so the download manager, the
// onboarding screen and Settings all agree on what may happen next.

export interface DiskTruth {
  /** The model file is on disk and its size matches the manifest. */
  modelPresent: boolean;
  /** Bytes already written to the partial file, 0 when there is none. */
  partialBytes: number;
}

export interface ReconcileResult {
  status: AdvancedSearchStatus;
  /** Why the state changed, for the log and for Settings. */
  reason: string;
}

/**
 * Makes the saved state agree with the disk. A state that claims a model the
 * disk does not have is repaired here, so no search bar ever waits on a model
 * that is not there.
 */
export const reconcileStatus = (
  status: AdvancedSearchStatus,
  disk: DiskTruth,
): ReconcileResult => {
  if (status === "READY" && !disk.modelPresent) {
    return {
      status: "DOWNLOAD_FAILED",
      reason: "The model file is missing, so it must be downloaded again.",
    };
  }
  if (status === "DOWNLOADING" && !disk.modelPresent) {
    return {
      status: "DOWNLOADING",
      reason:
        disk.partialBytes > 0
          ? "A partial download is on disk and will resume."
          : "The download will start again from the beginning.",
    };
  }
  if ((status === "DISABLED" || status === "OPTED_OUT") && disk.modelPresent) {
    return {
      status,
      reason: "Model files were left behind and will be deleted.",
    };
  }
  return { status, reason: "The saved state matches the disk." };
};

/** A download may start from these states, and only these. */
export const canStartDownload = (status: AdvancedSearchStatus): boolean =>
  status === "NOT_ASKED" ||
  status === "OPTED_OUT" ||
  status === "DOWNLOAD_FAILED" ||
  status === "DISABLED";

/** The state after the file is on disk and its size is verified. */
export const afterVerified = (): AdvancedSearchStatus => "READY";

/** The state after the user turns the feature off. */
export const afterTurnOff = (): AdvancedSearchStatus => "DISABLED";

/** The state after the user says "Not now". */
export const afterOptOut = (): AdvancedSearchStatus => "OPTED_OUT";

/** True while the onboarding screen must not let the user leave. */
export const isBlocking = (status: AdvancedSearchStatus): boolean =>
  status === "DOWNLOADING";

export type NoticeKind = "progress" | "complete" | "failed";

/**
 * Where a tapped notice goes, decided from the state that is true now rather
 * than the state when the notice was posted. A stale progress notice after a
 * finished download therefore lands on the "continue" destination.
 */
export const destinationForNotice = (
  kind: NoticeKind,
  status: AdvancedSearchStatus,
): string => {
  if (status === "READY") return "/advanced-search?done=1";
  if (status === "DOWNLOAD_FAILED") return "/advanced-search?retry=1";
  if (status === "DOWNLOADING") return "/advanced-search";
  if (kind === "complete") return "/advanced-search?done=1";
  return "/advanced-search";
};
