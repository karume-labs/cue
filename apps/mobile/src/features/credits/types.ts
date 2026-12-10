import bundled from "../../../attributions.json";

// Credits for the developer's own projects. They are not network content in
// the usual sense: they are a small, honest note shown only at rest moments.
// Every field is checked before use, so a bad file can never break a screen.

export const CREDIT_SCHEMA_VERSION = 1;

/** Where a credit may appear. Every surface asks the one gate in gate.ts. */
export const CREDIT_PLACEMENTS = [
  "player_paused",
  "library_empty",
  "highlights_empty",
  "search_idle",
  "settings",
  "about",
] as const;

export type CreditPlacement = (typeof CREDIT_PLACEMENTS)[number];

export type CreditCategory = "app" | "studio";

export interface CreditItem {
  id: string;
  name: string;
  tagline: string;
  url: string;
  /** A key in the bundled icon list (`assets/credits/<key>.png`). */
  iconAsset?: string;
  /** A remote icon. https only; saved to the image cache by the platform. */
  iconUrl?: string;
  category: CreditCategory;
  placements: CreditPlacement[];
  priority: number;
  startDate?: number;
  endDate?: number;
  enabled: boolean;
}

export interface CreditList {
  schemaVersion: number;
  updatedAt?: string;
  /** Remote kill switch: false hides every credit, whatever the local toggle. */
  enabled: boolean;
  items: CreditItem[];
}

// Only these hosts may be opened from a credit, so a bad edit of the remote
// file cannot send a user to a place the app does not control.
const ALLOWED_HOSTS = ["karume.one", "github.com"];

/** True for an https URL on an allowed host (or one of its subdomains). */
export const isAllowedCreditUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || !value.startsWith("https://")) return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return ALLOWED_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const toDate = (value: unknown): number | undefined => {
  if (typeof value !== "string" || !value) return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : undefined;
};

const placementsOf = (value: unknown): CreditPlacement[] | null => {
  if (!Array.isArray(value)) return null;
  const seen = new Set<CreditPlacement>();
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    if ((CREDIT_PLACEMENTS as readonly string[]).includes(entry)) {
      seen.add(entry as CreditPlacement);
    }
  }
  return seen.size > 0 ? [...seen] : null;
};

const itemOf = (raw: unknown): CreditItem | null => {
  if (!isRecord(raw)) return null;
  const id = text(raw.id, 48);
  const name = text(raw.name, 40);
  const tagline = text(raw.tagline, 90);
  const placements = placementsOf(raw.placements);
  if (!id || !name || !tagline || !placements) return null;
  if (!isAllowedCreditUrl(raw.url)) return null;
  const iconAsset = text(raw.iconAsset, 32) || undefined;
  const iconUrl = isAllowedCreditUrl(raw.iconUrl) ? raw.iconUrl : undefined;
  const category: CreditCategory = raw.category === "studio" ? "studio" : "app";
  const priority =
    typeof raw.priority === "number" && Number.isFinite(raw.priority)
      ? raw.priority
      : 0;
  return {
    id,
    name,
    tagline,
    url: raw.url,
    iconAsset,
    iconUrl,
    category,
    placements,
    priority,
    startDate: toDate(raw.startDate),
    endDate: toDate(raw.endDate),
    enabled: raw.enabled !== false,
  };
};

/**
 * Turns an unknown payload into a usable list, or `null` when the top level is
 * not a list this app understands. A bad item is dropped, the good ones stay.
 */
export const readCreditList = (payload: unknown): CreditList | null => {
  if (!isRecord(payload)) return null;
  const schemaVersion =
    typeof payload.schemaVersion === "number" ? payload.schemaVersion : 0;
  // A newer schema can mean fields this build would draw wrongly.
  if (schemaVersion > CREDIT_SCHEMA_VERSION) return null;
  if (!Array.isArray(payload.items)) return null;
  const items: CreditItem[] = [];
  const seen = new Set<string>();
  for (const raw of payload.items) {
    const item = itemOf(raw);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }
  if (items.length === 0) return null;
  return {
    schemaVersion: schemaVersion || CREDIT_SCHEMA_VERSION,
    updatedAt: text(payload.updatedAt, 40) || undefined,
    enabled: payload.enabled !== false,
    items,
  };
};

/** The list that ships in the APK: first start, and the last fallback. */
export const BUNDLED_CREDITS: CreditList = readCreditList(bundled) ?? {
  schemaVersion: CREDIT_SCHEMA_VERSION,
  enabled: true,
  items: [],
};
