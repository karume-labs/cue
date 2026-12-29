import * as SecureStore from "expo-secure-store";

const TMDB_KEY_NAME = "cue_tmdb_api_key";

// The TMDB key the user entered during onboarding or in Settings.
// Stored encrypted on the device (Android Keystore). No key comes from the
// build: a clone installs with no key and onboarding asks for one.
let cachedKey: string | null | undefined;

export const loadTmdbKey = async (): Promise<string | null> => {
  if (cachedKey !== undefined) return cachedKey;
  cachedKey = await SecureStore.getItemAsync(TMDB_KEY_NAME);
  return cachedKey;
};

export const getTmdbKeySync = (): string => {
  return cachedKey ?? "";
};

export const saveTmdbKey = async (key: string): Promise<void> => {
  await SecureStore.setItemAsync(TMDB_KEY_NAME, key);
  cachedKey = key;
};

export const clearTmdbKey = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(TMDB_KEY_NAME);
  cachedKey = undefined;
};
