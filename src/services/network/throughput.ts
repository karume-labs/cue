// Measures download throughput once, then keeps the result for a while. The
// source ranking uses it to prefer smaller files on slow connections (E1).
// Call refreshThroughput() on start and when the app returns to the front.

const PROBE_URL = "https://speed.cloudflare.com/__down?bytes=400000";
const PROBE_TIMEOUT_MS = 6_000;
const CACHE_MS = 10 * 60_000;

let cachedKbps = 0;
let measuredAt = 0;
let inFlight: Promise<number> | null = null;

export const getMeasuredKbps = (): number => {
  if (Date.now() - measuredAt > CACHE_MS) return 0;
  return cachedKbps;
};

/**
 * Downloads a small file and returns the speed in kbit/s. Returns the last
 * value on failure; 0 means "no measurement" (ranking then uses seeds only).
 */
export const measureThroughput = async (): Promise<number> => {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      const response = await fetch(PROBE_URL, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`probe HTTP ${response.status}`);
      const bytes = (await response.arrayBuffer()).byteLength;
      const seconds = Math.max((Date.now() - started) / 1000, 0.2);
      const kbps = Math.round((bytes * 8) / 1000 / seconds);
      cachedKbps = kbps;
      measuredAt = Date.now();
      console.info(`[net] throughput ${kbps} kbit/s`);
      return kbps;
    } catch (error) {
      console.info(`[net] throughput probe failed: ${String(error)}`);
      return cachedKbps;
    } finally {
      clearTimeout(timer);
      inFlight = null;
    }
  })();
  return inFlight;
};

export type BandwidthClass = "unknown" | "slow" | "medium" | "fast";

export const bandwidthClass = (): BandwidthClass => {
  const kbps = getMeasuredKbps();
  if (kbps <= 0) return "unknown";
  if (kbps < 2_500) return "slow";
  if (kbps < 8_000) return "medium";
  return "fast";
};

/** Largest file size in bytes this connection can stream comfortably. */
export const maxComfortableBytes = (durationSeconds: number): number => {
  const cls = bandwidthClass();
  if (cls === "unknown" || durationSeconds <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  const usableKbps = getMeasuredKbps() * 0.75;
  // slow: 480p-ish 1.2 Mbit/s, medium: 3 Mbit/s, fast: 8 Mbit/s
  const kbpsCap = cls === "slow" ? 1_200 : cls === "medium" ? 3_000 : 8_000;
  const kbps = Math.min(usableKbps, kbpsCap);
  return (kbps * 1000 * durationSeconds) / 8;
};
