// The caps for credits: how often, and how long a dismissal lasts. Kept apart
// from the stores so the rule in pick.ts can be read and tested on its own.

/** A dismissed item stays hidden this long. */
export const DISMISS_MS = 30 * 24 * 60 * 60 * 1000;
/** No credit in the first day after the app is first opened. */
export const FIRST_DAY_MS = 24 * 60 * 60 * 1000;
/** At most this many on one day, across every surface. */
export const DAILY_CAP = 3;

/** The local calendar day, so the daily cap resets with the device's day. */
export const dayKey = (now: number): string => {
  const date = new Date(now);
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};
