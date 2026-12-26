// Compact token for shared clip links. Keep this codec in sync with
// apps/mobile/src/lib/shareClipToken.ts: the app encodes the link and the site
// decodes the same token for the preview.
//
// Bytes (big-endian):
//   0      version (low 4 bits = 1), TV flag (0x10), mode (bits 5-6: 1 stream, 2 local)
//   1-4    TMDB id (0 = none)
//   5-6    season (0 = none)
//   7-8    episode (0 = none)
//   9-10   file index (0xffff = none)
//   11-14  start, centiseconds
//   15-18  end, centiseconds
//   19-38  20-byte info hash (all zero = none)
//   39     title byte length
//   then title UTF-8, note length + UTF-8, download id length + UTF-8
export interface ClipTokenPayload {
  title: string;
  note?: string;
  start: number;
  end: number;
  mode?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  season?: number;
  episode?: number;
}

const B64URL =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const TITLE_MAX_BYTES = 180;
const NOTE_MAX_BYTES = 240;
const DOWNLOAD_MAX_BYTES = 160;

const encodeUtf8 = (text: string): number[] => {
  const bytes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
};

const decodeUtf8 = (bytes: number[]): string | null => {
  let out = "";
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index++];
    if (first < 0x80) {
      out += String.fromCodePoint(first);
      continue;
    }
    let needed = 0;
    let code = 0;
    let minimum = 0;
    if ((first & 0xe0) === 0xc0) {
      needed = 1;
      code = first & 0x1f;
      minimum = 0x80;
    } else if ((first & 0xf0) === 0xe0) {
      needed = 2;
      code = first & 0x0f;
      minimum = 0x800;
    } else if ((first & 0xf8) === 0xf0) {
      needed = 3;
      code = first & 0x07;
      minimum = 0x10000;
    } else {
      return null;
    }
    if (index + needed > bytes.length) return null;
    for (let count = 0; count < needed; count++) {
      const next = bytes[index++];
      if ((next & 0xc0) !== 0x80) return null;
      code = (code << 6) | (next & 0x3f);
    }
    if (
      code < minimum ||
      code > 0x10ffff ||
      (code >= 0xd800 && code <= 0xdfff)
    ) {
      return null;
    }
    out += String.fromCodePoint(code);
  }
  return out;
};

const clampBytes = (text: string, max: number): string => {
  let out = "";
  let used = 0;
  for (const char of text) {
    const size = encodeUtf8(char).length;
    if (used + size > max) break;
    out += char;
    used += size;
  }
  return out;
};

const encodeBase64Url = (bytes: number[]): string => {
  let out = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const b0 = bytes[index];
    const b1 = bytes[index + 1];
    const b2 = bytes[index + 2];
    out += B64URL[b0 >> 2];
    out += B64URL[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    if (b1 !== undefined) {
      out += B64URL[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    }
    if (b2 !== undefined) out += B64URL[b2 & 63];
  }
  return out;
};

const decodeBase64Url = (text: string): number[] | null => {
  const clean = text.replace(/=+$/, "");
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) return null;
  if (clean.length % 4 === 1) return null;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    const value = B64URL.indexOf(char);
    if (value < 0) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return bytes;
};

const uintIn = (value: unknown, max: number): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < 0) return 0;
  return rounded > max ? max : rounded;
};

const centiseconds = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  const cs = Math.round(value * 100);
  if (cs <= 0) return 0;
  return cs > 0xffffffff ? 0xffffffff : cs;
};

const hashBytes = (hash?: string): number[] | null => {
  if (!hash) return null;
  const clean = hash.trim().toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(clean)) return null;
  const out: number[] = [];
  for (let index = 0; index < 40; index += 2) {
    out.push(Number.parseInt(clean.slice(index, index + 2), 16));
  }
  return out.some((byte) => byte !== 0) ? out : null;
};

const writeU16 = (bytes: number[], offset: number, value: number): void => {
  bytes[offset] = (value >> 8) & 0xff;
  bytes[offset + 1] = value & 0xff;
};

const writeU32 = (bytes: number[], offset: number, value: number): void => {
  bytes[offset] = Math.floor(value / 0x1000000) & 0xff;
  bytes[offset + 1] = Math.floor(value / 0x10000) & 0xff;
  bytes[offset + 2] = Math.floor(value / 0x100) & 0xff;
  bytes[offset + 3] = value & 0xff;
};

const readU16 = (bytes: number[], offset: number): number =>
  (bytes[offset] << 8) | bytes[offset + 1];

const readU32 = (bytes: number[], offset: number): number =>
  bytes[offset] * 0x1000000 +
  bytes[offset + 1] * 0x10000 +
  bytes[offset + 2] * 0x100 +
  bytes[offset + 3];

export const encodeClipToken = (payload: ClipTokenPayload): string => {
  const titleBytes = encodeUtf8(
    clampBytes((payload.title ?? "").trim(), TITLE_MAX_BYTES),
  );
  const noteBytes = encodeUtf8(
    clampBytes((payload.note ?? "").trim(), NOTE_MAX_BYTES),
  );
  const downloadBytes = encodeUtf8(
    clampBytes((payload.downloadId ?? "").trim(), DOWNLOAD_MAX_BYTES),
  );

  const bytes: number[] = new Array(40).fill(0);
  const mode = payload.mode === "stream" ? 1 : payload.mode === "local" ? 2 : 0;
  bytes[0] =
    (1 & 0x0f) | (payload.mediaType === "tv" ? 0x10 : 0) | ((mode & 3) << 5);
  writeU32(bytes, 1, uintIn(payload.tmdbId, 0xffffffff) ?? 0);
  writeU16(bytes, 5, uintIn(payload.season, 0xffff) ?? 0);
  writeU16(bytes, 7, uintIn(payload.episode, 0xffff) ?? 0);
  writeU16(bytes, 9, uintIn(payload.fileIndex, 0xfffe) ?? 0xffff);
  writeU32(bytes, 11, centiseconds(payload.start));
  writeU32(bytes, 15, centiseconds(payload.end));
  const hash = hashBytes(payload.hash);
  if (hash) {
    for (let index = 0; index < 20; index++) bytes[19 + index] = hash[index];
  }
  bytes[39] = titleBytes.length;
  bytes.push(
    ...titleBytes,
    noteBytes.length,
    ...noteBytes,
    downloadBytes.length,
    ...downloadBytes,
  );
  return encodeBase64Url(bytes);
};

export const decodeClipToken = (token: string): ClipTokenPayload | null => {
  if (typeof token !== "string") return null;
  const clean = token.trim();
  if (!clean) return null;
  const bytes = decodeBase64Url(clean);
  if (!bytes || bytes.length < 42) return null;
  const flags = bytes[0];
  if ((flags & 0x0f) !== 1) return null;

  const titleLength = bytes[39];
  let offset = 40;
  if (offset + titleLength > bytes.length) return null;
  const titleBytes = bytes.slice(offset, offset + titleLength);
  offset += titleLength;

  if (offset >= bytes.length) return null;
  const noteLength = bytes[offset++];
  if (offset + noteLength > bytes.length) return null;
  const noteBytes = bytes.slice(offset, offset + noteLength);
  offset += noteLength;

  if (offset >= bytes.length) return null;
  const downloadLength = bytes[offset++];
  if (offset + downloadLength > bytes.length) return null;
  const downloadBytes = bytes.slice(offset, offset + downloadLength);
  offset += downloadLength;
  if (offset !== bytes.length) return null;

  const title = decodeUtf8(titleBytes);
  const note = decodeUtf8(noteBytes);
  const downloadId = decodeUtf8(downloadBytes);
  if (title === null || note === null || downloadId === null) return null;

  const start = readU32(bytes, 11) / 100;
  const end = Math.max(readU32(bytes, 15) / 100, start + 1);
  const payload: ClipTokenPayload = {
    title: title.trim() || "Shared clip",
    start,
    end,
  };

  const trimmedNote = note.trim();
  if (trimmedNote) payload.note = trimmedNote;
  if (downloadId.trim()) payload.downloadId = downloadId.trim();

  const mode = (flags >> 5) & 3;
  if (mode === 1) payload.mode = "stream";
  else if (mode === 2) payload.mode = "local";

  const tmdbId = readU32(bytes, 1);
  if (tmdbId > 0) {
    payload.tmdbId = tmdbId;
    payload.mediaType = (flags & 0x10) !== 0 ? "tv" : "movie";
  }
  const season = readU16(bytes, 5);
  if (season > 0) payload.season = season;
  const episode = readU16(bytes, 7);
  if (episode > 0) payload.episode = episode;
  const fileIndex = readU16(bytes, 9);
  if (fileIndex !== 0xffff) payload.fileIndex = fileIndex;

  const hash = bytes.slice(19, 39);
  if (hash.some((byte) => byte !== 0)) {
    payload.hash = hash
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  return payload;
};
