import { getDownloadsStoragePath } from "@/services/storage-location";
import TorrentDaemon from "~/modules/torrent-daemon";

const normalizeHash = (hash: string): string => hash.trim().toLowerCase();

class StreamManager {
  private daemonStarted = false;
  private streamUrls = new Map<string, string>();
  private pendingStarts = new Set<string>();
  private stopRequested = new Set<string>();

  private async ensureDaemonStarted() {
    if (!this.daemonStarted) {
      const storagePath = getDownloadsStoragePath();
      await TorrentDaemon.startDaemon(storagePath);
      this.daemonStarted = true;
    }
  }

  hasActiveStreams(): boolean {
    return this.streamUrls.size > 0 || this.pendingStarts.size > 0;
  }

  hasActiveStream(hash: string): boolean {
    const normalized = normalizeHash(hash);
    const active = [...this.streamUrls.keys(), ...this.pendingStarts];
    return active.some(
      (key) => key === normalized || key.startsWith(`${normalized}:`),
    );
  }

  async stopDaemon() {
    if (!this.daemonStarted) return;
    await TorrentDaemon.stopDaemon().catch(() => {});
    this.daemonStarted = false;
  }

  private static streamKey(hash: string, index?: number): string {
    return index == null ? hash : `${hash}:${index}`;
  }

  async startStreaming(magnet: string, hash: string): Promise<string> {
    return this.startStreamingInternal(normalizeHash(hash), undefined, () =>
      TorrentDaemon.streamTorrent(magnet),
    );
  }

  async startStreamingFile(
    magnet: string,
    hash: string,
    index: number,
  ): Promise<string> {
    return this.startStreamingInternal(normalizeHash(hash), index, () =>
      TorrentDaemon.streamTorrentFile(magnet, index),
    );
  }

  private async startStreamingInternal(
    hash: string,
    index: number | undefined,
    start: () => Promise<string>,
  ): Promise<string> {
    await this.ensureDaemonStarted();

    const key = StreamManager.streamKey(hash, index);
    const existing = this.streamUrls.get(key);
    if (existing) return existing;

    this.pendingStarts.add(key);

    try {
      const url = await start();
      if (this.stopRequested.has(key)) {
        this.stopRequested.delete(key);
        await TorrentDaemon.stopStreaming(hash).catch(() => {});
        return url;
      }
      this.streamUrls.set(key, url);
      return url;
    } catch (error) {
      console.error("Failed to start streaming:", error);
      this.stopRequested.delete(key);
      await TorrentDaemon.stopStreaming(hash).catch(() => {});
      throw error;
    } finally {
      this.pendingStarts.delete(key);
    }
  }

  async stopStreaming(hash: string) {
    const normalized = normalizeHash(hash);
    const keys = [...this.streamUrls.keys(), ...this.pendingStarts].filter(
      (key) => key === normalized || key.startsWith(`${normalized}:`),
    );

    for (const key of keys) {
      if (this.pendingStarts.has(key)) {
        this.stopRequested.add(key);
        this.streamUrls.delete(key);
        continue;
      }
      this.streamUrls.delete(key);
    }

    if (keys.length === 0) return;
    try {
      await TorrentDaemon.stopStreaming(normalized);
    } catch (error) {
      console.error("Failed to stop stream:", error);
    }
  }

  // playing and nothing the user downloaded gets deleted.
  async cleanupOrphanedStreamData() {
    try {
      await this.ensureDaemonStarted();
      await TorrentDaemon.cleanupStreamingDirectories();
    } catch (error) {
      console.error("Failed to clean orphaned stream data:", error);
    }
  }

  async cleanupInactiveStreams() {
    try {
      await TorrentDaemon.cleanupStreamingDirectories();
    } catch (error) {
      console.error("Failed to cleanup streaming directories:", error);
    }
  }

  async cleanupAllStreams() {
    const hashes = [...this.streamUrls.keys(), ...this.pendingStarts];
    for (const hash of hashes) {
      await this.stopStreaming(hash);
    }
  }
}

export const StreamService = new StreamManager();
