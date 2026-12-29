import { Directory, File } from "expo-file-system";
import type { MediaSource, SourceStatus } from "@/stores/sources-store";

// Checks a source before it is kept, and again whenever the user asks. Each
// answer is a plain result: a status and one line the user can read.

export interface SourceCheck {
  status: SourceStatus;
  message: string;
}

const MISSING = "This path cannot be opened. Pick the file again.";
const UNREACHABLE =
  "The server did not answer. Check the address and the network.";
const DENIED = "The server is reachable but the sign-in was refused.";

const checkFile = (uri: string): SourceCheck => {
  try {
    const path = uri.replace(/^file:\/\//, "");
    const isDirectory = path.endsWith("/");
    const exists = isDirectory
      ? new Directory(`file://${path}`).exists
      : new File(`file://${path}`).exists;
    return exists
      ? { status: "ok", message: "The file is on this device." }
      : { status: "error", message: MISSING };
  } catch {
    return { status: "error", message: MISSING };
  }
};

// A tiny base64 encoder. Some Android builds have no global btoa, and the
// Basic auth header needs one.
const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const toBase64 = (text: string): string => {
  const bytes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    out += BASE64[b0 >> 2];
    out += BASE64[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    out += b1 === undefined ? "=" : BASE64[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    out += b2 === undefined ? "=" : BASE64[b2 & 63];
  }
  return out;
};

const checkServer = async (
  source: Pick<MediaSource, "uri" | "username" | "password">,
): Promise<SourceCheck> => {
  const url = source.uri.trim();
  if (!/^https?:\/\//i.test(url)) {
    return {
      status: "error",
      message: "The address must start with http:// or https://.",
    };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const headers: Record<string, string> = {};
    if (source.username) {
      headers.Authorization = `Basic ${toBase64(`${source.username}:${source.password ?? ""}`)}`;
    }
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
    });
    if (response.status === 401 || response.status === 403) {
      return { status: "needs-auth", message: DENIED };
    }
    if (response.status >= 400) {
      return {
        status: "error",
        message: `The server answered ${response.status}.`,
      };
    }
    return { status: "ok", message: `The server answered ${response.status}.` };
  } catch {
    return { status: "error", message: UNREACHABLE };
  } finally {
    clearTimeout(timer);
  }
};

export const checkSource = async (
  source: Pick<MediaSource, "kind" | "uri" | "username" | "password">,
): Promise<SourceCheck> => {
  if (!source.uri.trim()) {
    return { status: "error", message: "Add a file or an address first." };
  }
  return source.kind === "file"
    ? checkFile(source.uri.trim())
    : checkServer(source);
};

/** One word for the status pill. */
export const statusLabel = (status: SourceStatus): string => {
  switch (status) {
    case "ok":
      return "Ready";
    case "needs-auth":
      return "Sign-in";
    case "error":
      return "Problem";
    default:
      return "Not checked";
  }
};
