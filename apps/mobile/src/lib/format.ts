// One decimal place everywhere a rating shows: 7.892 becomes "7.9" and an
// unknown rating (0) shows nothing.
export const formatRating = (rating?: number | null): string =>
  rating != null && Number.isFinite(rating) && rating > 0
    ? rating.toFixed(1)
    : "";

export const formatSize = (bytes: number): string => {
  if (bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unit]}`;
};

export const formatTime = (seconds: number): string => {
  if (Number.isNaN(seconds)) return "00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0)
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

export const formatSpeed = (bytesPerSec: number): string => {
  if (!bytesPerSec || bytesPerSec === 0) return "0 B/s";
  if (bytesPerSec < 1024) return `${bytesPerSec} B/s`;
  if (bytesPerSec < 1024 * 1024)
    return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
};

// Seconds left at the current speed, or null when the total or the speed is
// not known yet (queued, starting, stalled).
export const etaSeconds = (
  progress: number,
  totalBytes?: number,
  speed?: number,
): number | null => {
  if (!totalBytes || totalBytes <= 0 || !speed || speed <= 0) return null;
  const remaining = Math.max(totalBytes * (1 - progress), 0);
  if (remaining <= 0) return null;
  return remaining / speed;
};

export const formatEta = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.max(Math.round(seconds), 1);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m left`;
  if (m > 0) return `${m}m ${s}s left`;
  return `${s}s left`;
};
