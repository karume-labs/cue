export const PROGRESS_CHANNEL = "advanced-search-progress";

export const ALERT_CHANNEL = "advanced-search-alerts";

export const NOTICE_ID = "advanced-search-download";

export const NOTICE_KEY = "advancedSearch";

export type NoticeKind = "progress" | "complete" | "failed";

export const MIN_PERCENT_STEP = 1;

export const MIN_INTERVAL_MS = 1000;

export const noticeKind = (data: unknown): NoticeKind | null => {
  if (typeof data !== "object" || data === null) return null;
  const value = (data as Record<string, unknown>)[NOTICE_KEY];
  return value === "progress" || value === "complete" || value === "failed"
    ? value
    : null;
};
