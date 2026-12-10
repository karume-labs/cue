import * as SecureStore from "expo-secure-store";
import { TMDB_API_KEY as BUILD_TIME_KEY } from "@/lib/constants";

const TMDB_KEY_NAME = "cue_tmdb_api_key";

// Key that the user entered during onboarding or in Settings.
// Stored encrypted on the device (Android Keystore).
let cachedKey: string | null | undefined;

export async function loadTmdbKey(): Promise<string | null> {
  if (cachedKey !== undefined) return cachedKey;
  const stored = await SecureStore.getItemAsync(TMDB_KEY_NAME);
  cachedKey = stored ?? (BUILD_TIME_KEY || null);
  return cachedKey;
}

export function getTmdbKeySync(): string {
  return cachedKey ?? BUILD_TIME_KEY ?? "";
}

export async function saveTmdbKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(TMDB_KEY_NAME, key);
  cachedKey = key;
}

export async function clearTmdbKey(): Promise<void> {
  await SecureStore.deleteItemAsync(TMDB_KEY_NAME);
  cachedKey = undefined;
}
