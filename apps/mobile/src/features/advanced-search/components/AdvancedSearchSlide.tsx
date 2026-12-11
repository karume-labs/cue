import { Check, Sparkles, WifiOff } from "lucide-react-native";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState, TouchableOpacity, View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { advancedSearchDownloader } from "../model/download";
import { formatModelSize, measureModelBytes } from "../model/manifest";
import { requestNotificationPermission } from "../notifications";
import { useAdvancedSearchStore } from "../state";

interface AdvancedSearchSlideProps {
  /** Called when the user is done with this step, by any route. */
  onContinue: () => void;
  topInset: number;
  /** Room left for a fixed button bar below the slide, in onboarding. */
  bottomPadding?: number;
}

const EXAMPLES = ["funny cop show", "anime where the hero is a pirate"];

/**
 * The onboarding step for Advanced search. It is the ask, the download and the
 * way out, in one place: the user cannot leave while the transfer is healthy,
 * and can always leave after a failure.
 */
export const AdvancedSearchSlide = ({
  onContinue,
  topInset,
  bottomPadding = 24,
}: AdvancedSearchSlideProps) => {
  const status = useAdvancedSearchStore((state) => state.status);
  const progress = useAdvancedSearchStore((state) => state.progress);
  const bytes = useAdvancedSearchStore((state) => state.bytes);
  const totalBytes = useAdvancedSearchStore((state) => state.totalBytes);
  const lastError = useAdvancedSearchStore((state) => state.lastError);
  const setStatus = useAdvancedSearchStore((state) => state.setStatus);
  const [size, setSize] = useState(0);
  const [onCellular, setOnCellular] = useState(false);
  const [offline, setOffline] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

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

  const enable = useCallback(async () => {
    const granted = await requestNotificationPermission();
    setPermissionDenied(!granted);
    setStatus("DOWNLOADING");
    void advancedSearchDownloader.start();
  }, [setStatus]);

  const notNow = useCallback(() => {
    setStatus("OPTED_OUT");
    onContinue();
  }, [onContinue, setStatus]);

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
          <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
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
        <Button className="w-full min-h-12 rounded-md" onPress={onContinue}>
          <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
            Continue
          </Text>
        </Button>
      </>,
    );
  }

  if (status === "DOWNLOADING") {
    return body(
      <>
        <View className="items-center mb-4">
          <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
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

        <View className="h-3 rounded-full bg-muted overflow-hidden">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.max(2, percent)}%` }}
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
          <View className="mt-6 flex-row items-center gap-2 rounded-xl border border-border/60 bg-card px-4 py-3">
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
        <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-8">
          {lastError ??
            "The model did not arrive in one piece. Try again, or carry on without it."}
        </Text>
        <Button
          className="w-full min-h-12 rounded-md"
          onPress={() => {
            setStatus("DOWNLOADING");
            void advancedSearchDownloader.start();
          }}
        >
          <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
            Retry
          </Text>
        </Button>
        <TouchableOpacity
          onPress={notNow}
          accessibilityRole="button"
          accessibilityLabel="Continue without Advanced search"
          className="mt-4 min-h-12 items-center justify-center rounded-md border border-border"
        >
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            Continue without Advanced search
          </Text>
        </TouchableOpacity>
      </>,
    );
  }

  // The ask.
  return body(
    <>
      <View className="items-center mb-4">
        <View className="rounded-xl bg-primary/20 items-center justify-center size-20">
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

      <View className="rounded-xl border border-border/60 bg-card px-4 py-3 gap-1">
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

      <View className="mt-8 flex-row gap-3">
        <Button
          variant="outline"
          className="flex-1 min-h-12 rounded-md"
          onPress={notNow}
        >
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            Not now
          </Text>
        </Button>
        <Button className="flex-1 min-h-12 rounded-md" onPress={enable}>
          <Text className="text-[15px] leading-[22px] font-bold text-primary-foreground">
            Enable
          </Text>
        </Button>
      </View>
    </>,
  );
};

export default AdvancedSearchSlide;
