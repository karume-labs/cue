import ClipExporter from "../../../modules/clip-exporter";

// A small still at one moment, for the seek bar preview while scrubbing.
// Every second keeps one file, and the same second is never read twice, so a
// drag across the bar costs one decode per second of video it passes.

const cache = new Map<string, string>();

const hasSource = (uri: string | undefined | null): uri is string =>
  typeof uri === "string" && uri.length > 0;

export const thumbnailKey = (sourceUri: string, seconds: number): string =>
  `${sourceUri}::${Math.max(0, Math.round(seconds))}`;

/**
 * Returns a file URI for the frame at this moment, or null when the source
 * cannot give one. The call is native and runs off the JS thread.
 */
export const thumbnailAt = async ({
  sourceUri,
  seconds,
  headers,
}: {
  sourceUri?: string | null;
  seconds: number;
  headers?: Record<string, string>;
}): Promise<string | null> => {
  if (!hasSource(sourceUri)) return null;
  const key = thumbnailKey(sourceUri, seconds);
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const result = await ClipExporter.frameAt(
      sourceUri,
      Math.max(0, seconds) * 1000,
      `thumb-${Math.round(Math.max(0, seconds))}`,
      headers,
    );
    const uri = `file://${result.uri}`;
    // Keep the map small: the oldest entries are dropped first.
    if (cache.size > 120) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.set(key, uri);
    return uri;
  } catch {
    return null;
  }
};

/** Clears the memory cache. The files stay on disk and are reused on demand. */
export const clearThumbnailCache = () => cache.clear();
