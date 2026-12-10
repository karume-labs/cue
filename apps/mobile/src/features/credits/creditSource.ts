import { storage } from "@/features/shared/store/storage";
import { isPlaybackActive } from "./activity";
import { BUNDLED_CREDITS, type CreditList, readCreditList } from "./types";

// The credits list can change without an app release. It is one small JSON
// file on GitHub, asked for at most twice a day, in the background. A failed
// or bad answer keeps the saved copy, then the copy in the APK. Nothing here
// shows an error to the user.

// The raw copy of src/data/attributions.json in this repository. A file that
// moves in the repo needs this path changed with it.
export const CREDITS_URL =
  "https://raw.githubusercontent.com/karume-labs/cue/main/apps/mobile/src/data/attributions.json";

const LIST_KEY = "credits-list-v1";
const ETAG_KEY = "credits-etag-v1";
const FETCHED_KEY = "credits-fetched-at-v1";

const TIMEOUT_MS = 6000;
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;

export type CreditListSource = "bundled" | "saved" | "latest";

export interface CreditListLoad {
  list: CreditList;
  source: CreditListSource;
}

const readSaved = (): CreditList | null => {
  try {
    const raw = storage.getString(LIST_KEY);
    return raw ? readCreditList(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

const save = (list: CreditList, etag: string | null): void => {
  try {
    storage.set(LIST_KEY, JSON.stringify(list));
    storage.set(FETCHED_KEY, String(Date.now()));
    if (etag) storage.set(ETAG_KEY, etag);
  } catch (error) {
    console.warn("[credits] save failed", error);
  }
};

/** Counts a failed request, so a bad file is not asked for again at once. */
const markAttempt = (): void => {
  try {
    storage.set(FETCHED_KEY, String(Date.now()));
  } catch {
    // A failed write only means one extra request later.
  }
};

/** The copy on the device, or the copy in the APK. Never null. */
export const currentCredits = (): CreditList => readSaved() ?? BUNDLED_CREDITS;

export const readCredits = (): CreditListLoad => {
  const saved = readSaved();
  return saved
    ? { list: saved, source: "saved" }
    : { list: BUNDLED_CREDITS, source: "bundled" };
};

/** Clears everything this feature saved on the device. */
export const clearCreditsCache = (): void => {
  try {
    storage.remove(LIST_KEY);
    storage.remove(ETAG_KEY);
    storage.remove(FETCHED_KEY);
  } catch (error) {
    console.warn("[credits] clear failed", error);
  }
};

/**
 * Asks GitHub for the newest list. By default it does nothing when the saved
 * answer is younger than 12 hours. `force` is for the debug button in Settings.
 */
export const refreshCredits = async (
  options: { force?: boolean } = {},
): Promise<CreditListLoad> => {
  const saved = readSaved();
  // Never spend bandwidth next to a running stream.
  if (!options.force && isPlaybackActive()) {
    return saved
      ? { list: saved, source: "saved" }
      : { list: BUNDLED_CREDITS, source: "bundled" };
  }
  const last = Number(storage.getString(FETCHED_KEY) ?? 0);
  if (!options.force && Date.now() - last < REFRESH_AFTER_MS) {
    return saved
      ? { list: saved, source: "saved" }
      : { list: BUNDLED_CREDITS, source: "bundled" };
  }

  const etag = storage.getString(ETAG_KEY) ?? null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(CREDITS_URL, {
      signal: controller.signal,
      headers: {
        accept: "application/json",
        ...(etag ? { "if-none-match": etag } : {}),
      },
    });
    if (response.status === 304) {
      markAttempt();
      console.info("[credits] list unchanged");
      return { list: currentCredits(), source: "saved" };
    }
    if (!response.ok) throw new Error(`status ${response.status}`);
    const list = readCreditList(await response.json());
    if (!list) throw new Error("unusable list");
    save(list, response.headers.get("etag"));
    console.info(
      `[credits] list latest items=${list.items.length} enabled=${list.enabled}`,
    );
    return { list, source: "latest" };
  } catch (error) {
    markAttempt();
    const fallback = saved ? "saved" : "bundled";
    console.info(
      `[credits] list ${fallback} (${error instanceof Error ? error.message : "no list"})`,
    );
    return { list: currentCredits(), source: fallback };
  } finally {
    clearTimeout(timer);
  }
};

/** True when the saved answer is older than the refresh window. */
export const creditsAreStale = (): boolean => {
  const last = Number(storage.getString(FETCHED_KEY) ?? 0);
  return Date.now() - last >= REFRESH_AFTER_MS;
};
