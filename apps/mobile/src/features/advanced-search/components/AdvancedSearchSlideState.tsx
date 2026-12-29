import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { advancedSearchDownloader } from "@/features/advanced-search/model/download";
import {
  formatModelSize,
  measureModelBytes,
} from "@/features/advanced-search/model/manifest";
import { checkNotificationGrant } from "@/features/advanced-search/notifications";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";

// The onboarding CTA starts the download. Notifications are asked for first;
// a "no" never blocks the download.
export const enableAdvancedSearch = async () => {
  await checkNotificationGrant();
  useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
  void advancedSearchDownloader.start();
};

export const retryAdvancedSearch = () => {
  useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
  void advancedSearchDownloader.start();
};

export interface AdvancedSearchSlideProps {
  topInset: number;
  /** Room left for a fixed button bar below the slide, in onboarding. */
  bottomPadding?: number;
  /**
   * Set on the standalone screen a notification opens. It adds one button for
   * that screen; onboarding leaves it out, because the onboarding CTA acts.
   */
  onContinue?: () => void;
}

export const EXAMPLES = ["funny cop show", "anime where the hero is a pirate"];

export const AdvancedSearchSlideState = ({
  topInset,
  bottomPadding = 24,
  onContinue,
}: AdvancedSearchSlideProps) => {
  const status = useAdvancedSearchStore((state) => state.status);
  const progress = useAdvancedSearchStore((state) => state.progress);
  const bytes = useAdvancedSearchStore((state) => state.bytes);
  const totalBytes = useAdvancedSearchStore((state) => state.totalBytes);
  const lastError = useAdvancedSearchStore((state) => state.lastError);
  const [size, setSize] = useState(0);
  const [onCellular, setOnCellular] = useState(false);
  const [offline, setOffline] = useState(false);
  const [permissionDenied, _setPermissionDenied] = useState(false);
  // The exact size, read from the model files before anything is downloaded.
  useEffect(() => {
    let alive = true;
    void measureModelBytes().then((value) => {
      if (alive) setSize(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  // A cellular connection is said out loud before the download starts.
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        // biome-ignore lint/suspicious/noExplicitAny: optional module
        const Network: any = require("expo-network");
        const state = await Network.getNetworkStateAsync();
        if (!alive) return;
        setOnCellular(state?.type === Network.NetworkStateType?.CELLULAR);
        setOffline(state?.isConnected === false);
      } catch {
        // No network module: no warning, no block.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // The download resumes when the app comes back, and the screen keeps its
  // place: nothing here depends on being in the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (
        state === "active" &&
        useAdvancedSearchStore.getState().status === "DOWNLOADING"
      ) {
        void advancedSearchDownloader.start();
      }
    });
    return () => subscription.remove();
  }, []);

  const sizeLabel = useMemo(() => formatModelSize(size), [size]);

  // Every state scrolls: the block is tall on a short screen and taller still
  // with a large system font, and no button may sit out of reach.
  const body = (children: ReactNode) => (
    <PageScroll
      topPadding={topInset + 24}
      bottomPadding={bottomPadding}
      sidePadding={32}
    >
      {children}
    </PageScroll>
  );

  // The ask.
  return {
    body,
    bytes,
    lastError,
    offline,
    onCellular,
    onContinue,
    permissionDenied,
    progress,
    size,
    sizeLabel,
    status,
    totalBytes,
  };
};

export const useAdvancedSearchSlideState = AdvancedSearchSlideState;
