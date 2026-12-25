import { Check, Sparkles, WifiOff } from "lucide-react-native";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { AppState, View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { advancedSearchDownloader } from "../model/download";
import { formatModelSize, measureModelBytes } from "../model/manifest";
import { requestNotificationPermission } from "../notifications";
import { useAdvancedSearchStore } from "../state";

// The onboarding CTA starts the download. Notifications are asked for first;
// a "no" never blocks the download.
export const enableAdvancedSearch = async () => {
  await requestNotificationPermission();
  useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
  void advancedSearchDownloader.start();
};

export const retryAdvancedSearch = () => {
  useAdvancedSearchStore.getState().setStatus("DOWNLOADING");
  void advancedSearchDownloader.start();
};

interface AdvancedSearchSlideProps {
  topInset: number;
  /** Room left for a fixed button bar below the slide, in onboarding. */
  bottomPadding?: number;
  /**
   * Set on the standalone screen a notification opens. It adds one button for
   * that screen; onboarding leaves it out, because the onboarding CTA acts.
   */
  onContinue?: () => void;
}

const EXAMPLES = ["funny cop show", "anime where the hero is a pirate"];

/**
 * The onboarding step for Advanced search. It is the ask, the download and the
 * way out, in one place: the user cannot leave while the transfer is healthy,
 * and can always leave after a failure.
 */
export const AdvancedSearchSlide = ({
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

  const percent = Math.round(progress * 100);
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

  if (status === "READY") {
    return body(
      <>
        <View className="items-center mb-4">
          <View className="rounded-md bg-primary/20 items-center justify-center size-20">
            <Icon as={Check} size={40} className="text-primary" />
          </View>
        </View>
        <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
          Advanced search is ready.
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-8">
          It works offline from now on. Titles are being prepared in the
          background, and search gets better as they arrive.
        </Text>
        {onContinue && (
          <Button className="w-full min-h-12 rounded-md" onPress={onContinue}>
            <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
              Continue
            </Text>
          </Button>
        )}
      </>,
    );
  }

  if (status === "DOWNLOADING") {
    return body(
      <>
        <View className="items-center mb-4">
          <View className="rounded-md bg-primary/20 items-center justify-center size-20">
            <Icon as={Sparkles} size={40} className="text-primary" />
          </View>
        </View>
        <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
          Downloading Advanced search.
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-8">
          Keep this screen open. You can leave the app; the download carries on
          and a notification tells you when it is done.
        </Text>

        <View
          className="rounded-md bg-muted overflow-hidden"
          style={{ height: 12 }}
        >
          <View
            className="rounded-md bg-primary"
            style={{
              height: 12,
              width: `${percent > 0 ? Math.max(2, percent) : 0}%`,
            }}
          />
        </View>
        <View className="flex-row items-center justify-between mt-3">
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            {percent}%
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {formatModelSize(bytes)} of {formatModelSize(totalBytes || size)}
          </Text>
        </View>

        {offline && (
          <View className="mt-6 flex-row items-center gap-2 rounded-md border border-border/60 bg-card px-4 py-3">
            <Icon as={WifiOff} size={16} className="text-muted-foreground" />
            <Text className="flex-1 text-[13px] leading-[18px] text-muted-foreground">
              Waiting for connection. The download resumes by itself.
            </Text>
          </View>
        )}

        {permissionDenied && (
          <Text className="mt-6 text-[13px] leading-[18px] text-muted-foreground text-center">
            Notifications are off, so keep the app open or check back here.
          </Text>
        )}
      </>,
    );
  }

  if (status === "DOWNLOAD_FAILED") {
    return body(
      <>
        <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
          The download stopped.
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-2">
          {lastError ?? "The model did not arrive in one piece. Try again."}
        </Text>
        {onContinue ? (
          <Button
            className="w-full min-h-12 rounded-md"
            onPress={retryAdvancedSearch}
          >
            <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
              Retry
            </Text>
          </Button>
        ) : (
          <Text className="text-[13px] leading-[18px] text-muted-foreground text-center">
            Tap Retry below to start the download again.
          </Text>
        )}
      </>,
    );
  }

  // The ask.
  return body(
    <>
      <View className="items-center mb-4">
        <View className="rounded-md bg-primary/20 items-center justify-center size-20">
          <Icon as={Sparkles} size={40} className="text-primary" />
        </View>
      </View>
      <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
        Search that understands you.
      </Text>
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
        Advanced search finds a title from a description, not only from its
        name. It runs on this phone, so it works offline and nothing you type
        leaves the device.
      </Text>

      <View className="rounded-md border border-border/60 bg-card px-4 py-3 gap-1">
        {EXAMPLES.map((example) => (
          <Text
            key={example}
            className="text-[15px] leading-[22px] text-foreground"
          >
            “{example}”
          </Text>
        ))}
      </View>

      <Text className="mt-5 text-[13px] leading-[18px] text-muted-foreground text-center">
        One download of {sizeLabel}, once. You can turn it off in Settings, and
        the model is deleted then.
      </Text>

      {onCellular && (
        <Text className="mt-3 text-[13px] leading-[18px] text-primary text-center">
          You are on mobile data. {sizeLabel} will use your allowance.
        </Text>
      )}

      {onContinue ? (
        <Button
          className="mt-8 w-full min-h-12 rounded-md"
          onPress={enableAdvancedSearch}
        >
          <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
            Download
          </Text>
        </Button>
      ) : (
        <Text className="mt-8 text-[13px] leading-[18px] text-muted-foreground text-center">
          Tap the button below to download it once.
        </Text>
      )}
    </>,
  );
};

export default AdvancedSearchSlide;
