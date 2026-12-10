// A dead torrent index must not stall the whole source search, but a slow one
// must still deliver: on the phone a single TPB answer took 25 s, and a 4.5 s
// cut threw it away, so the picker stayed empty. Each request is bounded well
// above that, and the provider race below waits longer still.
const TORRENT_REQUEST_TIMEOUT_MS = 20_000;

export const fetchWithTimeout = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
  timeoutMs: number = TORRENT_REQUEST_TIMEOUT_MS,
): Promise<Response> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};

// Resolve with a fallback when a provider is too slow, even if its underlying
// request is still winding down.
export const withTorrentTimeout = async <T>(
  promise: Promise<T>,
  fallback: T,
  timeoutMs: number = TORRENT_REQUEST_TIMEOUT_MS,
): Promise<T> => {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise.catch(() => fallback),
      new Promise<T>((resolve) => {
        timeout = setTimeout(() => resolve(fallback), timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
};
