import {
  decodeBase64Url,
  decodeUtf8,
  type MomentTokenPayload,
} from "@/lib/share-moment-token-helpers";

export const readU16 = (bytes: number[], offset: number): number =>
  (bytes[offset] << 8) | bytes[offset + 1];

export const readU32 = (bytes: number[], offset: number): number =>
  bytes[offset] * 0x1000000 +
  bytes[offset + 1] * 0x10000 +
  bytes[offset + 2] * 0x100 +
  bytes[offset + 3];

export const decodeMomentToken = (token: string): MomentTokenPayload | null => {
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
  const payload: MomentTokenPayload = {
    title: title.trim() || "Shared moment",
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
