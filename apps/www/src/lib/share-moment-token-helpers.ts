export interface MomentTokenPayload {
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

export const B64URL =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export const encodeUtf8 = (text: string): number[] => {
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

export const decodeUtf8 = (bytes: number[]): string | null => {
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

export const clampBytes = (text: string, max: number): string => {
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

export const decodeBase64Url = (text: string): number[] | null => {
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
