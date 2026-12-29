import { AdvancedSearchSlideContent } from "@/features/advanced-search/components/AdvancedSearchSlideContent";
import {
  type AdvancedSearchSlideProps,
  useAdvancedSearchSlideState,
} from "@/features/advanced-search/components/AdvancedSearchSlideState";

export {
  enableAdvancedSearch,
  retryAdvancedSearch,
} from "@/features/advanced-search/components/AdvancedSearchSlideState";

import { Check, Sparkles, WifiOff } from "lucide-react-native";
import { View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { retryAdvancedSearch } from "@/features/advanced-search/components/AdvancedSearchSlideState";
import { formatModelSize } from "@/features/advanced-search/model/manifest";

/**
 * The onboarding step for Advanced search. It is the ask, the download and the
 * way out, in one place: the user cannot leave while the transfer is healthy,
 * and can always leave after a failure.
 */
export const AdvancedSearchSlide = (props: AdvancedSearchSlideProps) => {
  const state = useAdvancedSearchSlideState(props);
  const {
    body,
    bytes,
    lastError,
    offline,
    onContinue,
    permissionDenied,
    progress,
    size,
    status,
    totalBytes,
  } = state;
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

        <MediaProgress
          progress={progress}
          state="downloading"
          detail={`${formatModelSize(bytes)} of ${formatModelSize(totalBytes || size)}`}
        />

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
  return <AdvancedSearchSlideContent state={state} />;
};
