import { TMDB_API_BASE_URL } from "@/lib/constants";
import { loadTmdbKey } from "@/services/TmdbKeyStore";

export const tmdbFetch = async <T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> => {
  const apiKey = await loadTmdbKey();
  if (!apiKey) {
    throw new Error("TMDB API key is missing. Enter it in Settings.");
  }

  const search = new URLSearchParams();
  search.set("api_key", apiKey);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }

  const response = await fetch(
    `${TMDB_API_BASE_URL}${path}?${search.toString()}`,
  );
  // V2 Step 1 (item 10): request-count baseline for the cache workstream.
  // Tagged so `adb logcat -s ReactNativeJS` can count calls per screen load.
  console.info(`[TMDB] ${response.status} ${path}`);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`TMDB request failed (${response.status}): ${body}`);
  }
  return (await response.json()) as T;
};
