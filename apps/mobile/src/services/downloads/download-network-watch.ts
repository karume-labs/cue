import {
  addNetworkStateListener,
  getNetworkStateAsync,
  type NetworkState,
  NetworkStateType,
} from "expo-network";
import type { DownloadManager } from "@/services/downloads/download-manager-types";

export const isNetworkOnline = (state: NetworkState): boolean =>
  state.isConnected !== false && state.isInternetReachable !== false;

export const isWifiOnline = (state: NetworkState): boolean =>
  isNetworkOnline(state) && state.type === NetworkStateType.WIFI;

// Watches the connection for the whole app. A drop pauses active downloads;
// WiFi returning resumes the ones that were running before the drop.
export const watchDownloadNetwork = (manager: DownloadManager) => {
  let online: boolean | null = null;
  let wifi: boolean | null = null;

  const apply = (state: NetworkState) => {
    const nextOnline = isNetworkOnline(state);
    const nextWifi = isWifiOnline(state);
    if (online === true && !nextOnline) {
      void manager.pauseForOffline().catch((error) => {
        console.error("Failed to pause downloads offline:", error);
      });
    } else if (wifi === false && nextWifi) {
      void manager.resumeAfterWifi().catch((error) => {
        console.error("Failed to resume downloads on WiFi:", error);
      });
    }
    online = nextOnline;
    wifi = nextWifi;
  };

  const subscription = addNetworkStateListener(apply);
  void getNetworkStateAsync()
    .then((state) => {
      // Seed only when no event has arrived first, so a stale read cannot
      // overwrite a fresher change.
      if (online !== null || wifi !== null) return;
      online = isNetworkOnline(state);
      wifi = isWifiOnline(state);
    })
    .catch(() => {
      // No network read at start: the listener still reports changes.
    });

  return () => subscription.remove();
};
