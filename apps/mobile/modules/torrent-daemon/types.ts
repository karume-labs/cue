export type DownloadNotificationState = "queued" | "downloading" | "paused";

export interface DownloadNotification {
  id: string;
  hash: string;
  title: string;
  label?: string;
  state: DownloadNotificationState;
  /** File index when this entry pins one episode of a multi-file torrent. */
  fileIndex?: number;
  /** Poster image URL shown on the notification, with the Cue badge. */
  poster?: string;
}

export interface TorrentStats {
  progress: number;
  downloadSpeed: number;
  uploadSpeed: number;
  bytesCompleted: number;
  totalBytes: number;
  seeds: number;
  peers: number;
}

export interface GlobalStats {
  bytesCompleted: number;
  totalBytes: number;
  uploadedBytes: number;
}

// Result of the SAF folder picker: the real filesystem `path` (used by the Go
// daemon) and the persisted `content://` tree `uri` (used for SAF file
// operations in JS). Either may be null when the folder can't be mapped.
export interface StorageDirectoryResult {
  path: string | null;
  uri: string | null;
}
