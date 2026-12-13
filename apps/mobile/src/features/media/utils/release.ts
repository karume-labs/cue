import type { Movie } from "@/types/movie";

// A title that is not out yet has no playable source. The detail screen, the
// source screen and the one-tap play path all ask this file, so a film such as
// an upcoming Avengers film never starts a failed torrent search.
const UNRELEASED_STATUSES = new Set([
  "rumored",
  "planned",
  "in production",
  "post production",
  "canceled",
  "cancelled",
]);

const pad = (value: number): string => String(value).padStart(2, "0");

/** Today on the phone, as `YYYY-MM-DD`, so a release day counts as out. */
export const todayIso = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** The release date of the title, or null when the source did not give one. */
export const releaseDateOf = (movie?: Movie): string | null => {
  const raw = movie?.releaseDate;
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
};

export const isReleased = (movie?: Movie): boolean => {
  if (!movie) return false;
  const date = releaseDateOf(movie);
  if (date) return date <= todayIso();
  const status = (movie.status ?? "").trim().toLowerCase();
  if (UNRELEASED_STATUSES.has(status)) return false;
  // No date and no status: keep the old behaviour and let it play.
  return true;
};

export const isUnreleased = (movie?: Movie): boolean =>
  Boolean(movie) && !isReleased(movie);

/**
 * True when an episode is out. An episode with no air date counts as out, so a
 * missing field never blocks a title that plays today.
 */
export const hasAired = (airDate?: string | null): boolean => {
  if (!airDate) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(airDate)) return true;
  return airDate <= todayIso();
};

/** "Dec 18" for an episode label, or "soon" when there is no date. */
export const shortDateLabel = (date?: string | null): string => {
  if (!date) return "soon";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "soon";
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** "Coming Dec 18, 2026", or "Not released yet" when there is no date. */
export const releaseLabel = (movie?: Movie): string => {
  const date = releaseDateOf(movie);
  if (!date) return "Not released yet";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Not released yet";
  const label = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `Coming ${label}`;
};
