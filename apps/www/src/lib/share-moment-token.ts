import {
  B64URL,
  clampBytes,
  encodeUtf8,
  type MomentTokenPayload,
} from "@/lib/share-moment-token-helpers";
import {
  centiseconds,
  hashBytes,
  uintIn,
  writeU32,
} from "@/lib/share-moment-token-helpers-2";

export { decodeMomentToken } from "@/lib/share-moment-token-helpers-3";

export type { MomentTokenPayload };

const TITLE_MAX_BYTES = 180;
const NOTE_MAX_BYTES = 240;
const DOWNLOAD_MAX_BYTES = 160;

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

const writeU16 = (bytes: number[], offset: number, value: number): void => {
  bytes[offset] = (value >> 8) & 0xff;
  bytes[offset + 1] = value & 0xff;
};

export const encodeMomentToken = (payload: MomentTokenPayload): string => {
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
