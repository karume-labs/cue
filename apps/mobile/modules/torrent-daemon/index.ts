import { requireNativeModule } from "expo-modules-core";
import type { TorrentDaemonInterface } from "./native-interface";

export type { TorrentDaemonInterface } from "./native-interface";
export type {
  DownloadNotification,
  DownloadNotificationState,
  GlobalStats,
  StorageDirectoryResult,
  TorrentStats,
} from "./types";

export default requireNativeModule<TorrentDaemonInterface>("TorrentDaemon");
