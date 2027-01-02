// TMDB sends 401 for a missing or rejected API key. The app also uses its own
// message when no key is stored yet. Both cases need the key row in Settings.
const KEY_ERROR_PATTERN =
  /TMDB API key is missing|TMDB request failed \(401\)|Invalid API key/i;

export const isTmdbKeyError = (message?: string | null) =>
  Boolean(message && KEY_ERROR_PATTERN.test(message));
