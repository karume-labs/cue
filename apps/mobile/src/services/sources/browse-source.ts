import type { MediaSource } from "@/stores/sources-store";

// Lists the video files a server shows in a folder listing, so the user can
// pick one and play it. Both a plain folder listing (Apache, nginx) and a
// WebDAV folder (nextcloud, many NAS boxes) are read. An API server such as
// Jellyfin answers neither, and then the user gets one clear line, not a
// silent empty list.

export interface RemoteFile {
  name: string;
  url: string;
}

const VIDEO_EXTENSIONS = [
  ".mp4",
  ".mkv",
  ".webm",
  ".m4v",
  ".mov",
  ".avi",
  ".m3u8",
];

const isVideo = (url: string): boolean => {
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  return VIDEO_EXTENSIONS.some((extension) => clean.endsWith(extension));
};

const nameOf = (url: string): string => {
  const clean = url.split("?")[0].split("#")[0];
  const last = clean.split("/").filter(Boolean).pop() ?? clean;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
};

const absolute = (base: string, href: string): string => {
  if (/^https?:\/\//i.test(href)) return href;
  const origin = base.match(/^https?:\/\/[^/]+/i)?.[0] ?? base;
  if (href.startsWith("/")) return `${origin}${href}`;
  return `${base.endsWith("/") ? base : `${base}/`}${href}`;
};

const headersFor = ({
  username,
  password,
}: Pick<MediaSource, "username" | "password">): Record<string, string> => {
  if (!username) return {};
  const token = `${username}:${password ?? ""}`;
  // Hermes has no btoa on every build, so the value is built here.
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = Array.from(token).map((char) => char.charCodeAt(0) & 0xff);
  let encoded = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index];
    const b = bytes[index + 1];
    const c = bytes[index + 2];
    encoded += alphabet[a >> 2];
    encoded += alphabet[((a & 3) << 4) | ((b ?? 0) >> 4)];
    encoded +=
      b === undefined ? "=" : alphabet[((b & 15) << 2) | ((c ?? 0) >> 6)];
    encoded += c === undefined ? "=" : alphabet[c & 63];
  }
  return { Authorization: `Basic ${encoded}` };
};

const parseLinks = (base: string, body: string): RemoteFile[] => {
  const found = new Map<string, RemoteFile>();
  const hrefs = body.match(/href\s*=\s*["']([^"']+)["']/gi) ?? [];
  for (const raw of hrefs) {
    const href = raw.replace(/^href\s*=\s*["']/i, "").replace(/["']$/, "");
    if (!href || href.startsWith("?") || href.startsWith("#")) continue;
    if (!isVideo(href)) continue;
    const url = absolute(base, href);
    found.set(url, { name: nameOf(url), url });
  }
  // WebDAV answers with <d:href> elements instead of links.
  const davHrefs =
    body.match(/<[a-z0-9]+:href>([^<]+)<\/[a-z0-9]+:href>/gi) ?? [];
  for (const raw of davHrefs) {
    const href = raw.replace(/<[^>]+>/g, "").trim();
    if (!href || !isVideo(href)) continue;
    const url = absolute(base, href);
    found.set(url, { name: nameOf(url), url });
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
};

export const listSourceFiles = async (
  source: Pick<MediaSource, "uri" | "username" | "password">,
): Promise<{ files: RemoteFile[]; error?: string }> => {
  const base = source.uri.trim().endsWith("/")
    ? source.uri.trim()
    : `${source.uri.trim()}/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const headers = headersFor(source);
    const response = await fetch(base, {
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        files: [],
        error:
          response.status === 401 || response.status === 403
            ? "The server refused the sign-in."
            : `The server answered ${response.status}. Point the address at a folder that lists its files.`,
      };
    }
    const body = await response.text();
    const files = parseLinks(base, body);
    if (files.length === 0) {
      return {
        files: [],
        error:
          "The server is reachable, but this page lists no video files. Use a folder listing or a direct file address.",
      };
    }
    return { files };
  } catch {
    return {
      files: [],
      error: "The server did not answer. Check the address and the network.",
    };
  } finally {
    clearTimeout(timer);
  }
};
