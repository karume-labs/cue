/**
 * Movie details for a link preview (Open Graph and X cards). New short links
 * read these from TMDB on the server when the link is opened. parseShareMeta
 * still reads the `m` query parameter used by older share links and cards.
 */
export interface ShareMeta {
  n: string;
  k: "movie" | "tv";
  y?: number;
  r?: number;
  d?: number;
  g?: string;
  o?: string;
  p?: string;
  b?: string;
}

const clamp = (value: string, max: number): string =>
  value.replace(/\s+/g, " ").trim().slice(0, max);

const text = (value: unknown, max: number): string | undefined => {
  if (typeof value !== "string") return undefined;
  const clean = clamp(value, max);
  return clean || undefined;
};

const numberIn = (
  value: unknown,
  min: number,
  max: number,
): number | undefined => {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  if (value < min || value > max) return undefined;
  return value;
};

const imagePath = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  if (!/^\/[A-Za-z0-9_.-]+$/.test(value) || value.length > 100)
    return undefined;
  return value;
};

export const parseShareMeta = (
  raw: string | null | undefined,
): ShareMeta | null => {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== "object") return null;
    const title = text(data.n, 120);
    if (!title) return null;
    const meta: ShareMeta = {
      n: title,
      k: data.k === "tv" ? "tv" : "movie",
    };
    const year = numberIn(data.y, 1870, 2100);
    if (year) meta.y = Math.round(year);
    const rating = numberIn(data.r, 0, 10);
    if (rating != null) meta.r = Math.round(rating * 10) / 10;
    const runtime = numberIn(data.d, 1, 2000);
    if (runtime) meta.d = Math.round(runtime);
    const genres = text(data.g, 80);
    if (genres) meta.g = genres;
    const overview = text(data.o, 600);
    if (overview) meta.o = overview;
    const poster = imagePath(data.p);
    if (poster) meta.p = poster;
    const backdrop = imagePath(data.b);
    if (backdrop) meta.b = backdrop;
    return meta;
  } catch {
    return null;
  }
};

export const runtimeLabel = (minutes: number): string => {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

export const metaFacts = (meta: ShareMeta): string => {
  const parts: string[] = [];
  if (meta.y) parts.push(String(meta.y));
  if (meta.k === "tv") parts.push("TV series");
  if (meta.r) parts.push(`${meta.r.toFixed(1)} / 10`);
  if (meta.d) parts.push(runtimeLabel(meta.d));
  return parts.join(" · ");
};

export const metaTitle = (meta: ShareMeta): string =>
  meta.y ? `${meta.n} (${meta.y})` : meta.n;

export const metaDescription = (meta: ShareMeta, lead?: string): string => {
  const facts = metaFacts(meta);
  const genres = meta.g ? meta.g : "";
  const line = [facts, genres].filter(Boolean).join(" · ");
  const summary = meta.o ? `${meta.o}` : "";
  const intro = lead?.trim() ?? "";
  const body = [intro, summary, line].filter(Boolean).join(" — ");
  const tail = "Open in Cue to watch.";
  const sep = " — ";
  const room = 300 - tail.length - sep.length;
  const clipped =
    body.length > room ? `${body.slice(0, room - 1).trimEnd()}…` : body;
  return clipped ? `${clipped}${sep}${tail}` : tail;
};

const imageParam = (meta: ShareMeta): string => {
  const { o: _overview, ...rest } = meta;
  return encodeURIComponent(JSON.stringify(rest));
};

// Bump when the card art changes so link previews request a fresh image.
export const SHARE_CARD_VERSION = 3;

export const ogImagePath = (meta: ShareMeta): string =>
  `/share-card.png?m=${imageParam(meta)}&v=${SHARE_CARD_VERSION}`;

export const ogImageUrl = (meta: ShareMeta, origin: URL | string): string =>
  new URL(ogImagePath(meta), origin).toString();

export const posterUrl = (path: string | undefined, size: string): string =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : "";

export const backdropUrl = (path: string | undefined, size: string): string =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : "";
