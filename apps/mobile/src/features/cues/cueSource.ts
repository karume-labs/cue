import { storage } from "@/features/shared/store/storage";
import { BUNDLED_CUES, type Cue, readCueList, setCues } from "./cueData";

// The Cues list can be replaced without an app release. At startup the saved
// copy, or the list in the APK, goes on screen at once. Then the app asks for
// the current `cues.json` in the background and keeps a copy on the device.
// A slow or dead network never holds up the first screen.

// The raw copy of src/data/cues.json in this repository. A file that moves in
// the repo needs this path changed with it.
export const CUES_URL =
  "https://raw.githubusercontent.com/karume-labs/cue/main/apps/mobile/src/data/cues.json";

const STORE_KEY = "cues-list-v1";
const TIMEOUT_MS = 2500;

export type CueSource = "bundled" | "saved" | "latest";

export interface CueLoadResult {
  source: CueSource;
  count: number;
}

/** The copy saved by an earlier start, or an empty list. */
export const readSavedCues = (): Cue[] => {
  try {
    const raw = storage.getString(STORE_KEY);
    return raw ? readCueList(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
};

const saveCues = (cues: Cue[]): void => {
  try {
    storage.set(STORE_KEY, JSON.stringify(cues));
  } catch (error) {
    console.warn("[cues] save failed", error);
  }
};

/**
 * Puts the saved copy in place at once, or keeps the list in the app when
 * nothing was saved. It never waits on the network, so the first screen can
 * draw while the refresh is still running.
 */
export const applySavedCues = (): CueLoadResult => {
  const saved = readSavedCues();
  if (saved.length > 0) {
    setCues(saved);
    return { source: "saved", count: saved.length };
  }
  return { source: "bundled", count: BUNDLED_CUES.length };
};

/**
 * Asks for the newest list in the background. A failed request changes
 * nothing: the saved copy or the list in the app stays on screen.
 */
export const refreshCues = async (): Promise<CueLoadResult> => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let payload: unknown;
    try {
      const response = await fetch(CUES_URL, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      payload = await response.json();
    } finally {
      clearTimeout(timer);
    }
    const latest = readCueList(payload);
    if (latest.length === 0) throw new Error("no usable Cues");
    saveCues(latest);
    setCues(latest);
    console.info(`[cues] list latest count=${latest.length}`);
    return { source: "latest", count: latest.length };
  } catch (error) {
    console.info(
      `[cues] refresh failed (${error instanceof Error ? error.message : "no list"}), kept the current list`,
    );
    return { source: "saved", count: 0 };
  }
};
