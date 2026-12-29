import { storage } from "@/features/shared/store/storage";

// Source hashes that failed to deliver bytes. Auto-pick skips them for a while,
// so a dead pack is not chosen again on every episode. A manual pick from the
// sources screen still works.
const KEY = "cue.badSources";
const BAD_TTL_MS = 12 * 60 * 60 * 1000;

type BadMap = Record<string, number>;

const normalize = (hash: string): string => hash.trim().toLowerCase();

const read = (): BadMap => {
  const raw = storage.getString(KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as BadMap;
  } catch {
    return {};
  }
};

const write = (map: BadMap): void => {
  storage.set(KEY, JSON.stringify(map));
};

const prune = (map: BadMap, now: number): BadMap => {
  const next: BadMap = {};
  for (const [hash, at] of Object.entries(map)) {
    if (typeof at === "number" && now - at < BAD_TTL_MS) next[hash] = at;
  }
  return next;
};

export const markBadSource = (hash: string): void => {
  if (!hash) return;
  const now = Date.now();
  const map = prune(read(), now);
  map[normalize(hash)] = now;
  write(map);
};

export const clearBadSource = (hash: string): void => {
  if (!hash) return;
  const key = normalize(hash);
  const map = prune(read(), Date.now());
  if (!(key in map)) return;
  delete map[key];
  write(map);
};

export const isBadSource = (hash: string): boolean => {
  if (!hash) return false;
  const now = Date.now();
  const map = read();
  const at = map[normalize(hash)];
  if (typeof at !== "number") return false;
  if (now - at < BAD_TTL_MS) return true;
  delete map[normalize(hash)];
  write(map);
  return false;
};
