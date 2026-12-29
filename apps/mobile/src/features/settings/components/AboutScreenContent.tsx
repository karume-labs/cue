import { ChevronLeft } from "lucide-react-native";
import { ScrollView, StatusBar, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { AboutScreenContentPart2 } from "@/features/settings/components/AboutScreenContentPart2";
import { AboutScreenContentPart3 } from "@/features/settings/components/AboutScreenContentPart3";
import { AboutScreenContentPart4 } from "@/features/settings/components/AboutScreenContentPart4";
import { AboutScreenContentPart5 } from "@/features/settings/components/AboutScreenContentPart5";
import type { useAboutScreenState } from "@/features/settings/components/use-about-screen-state";
import {
  checkForUpdates,
  installUpdate,
  sizeLabel,
  startDownload,
} from "@/features/updates/service";
import { router } from "@/lib/navigation";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface AboutScreenContentProps {
  state: ReturnType<typeof useAboutScreenState>;
}

export const AboutScreenContent = ({ state }: AboutScreenContentProps) => {
  const { insets, phase, remoteSize } = state;
  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top", "left", "right"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <HelpTouchable
            help={HELP.back}
            onPress={() => router.back()}
            className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </HelpTouchable>
          <Text variant="title" className="text-foreground">
            About
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <AboutScreenContentPart2 state={state} />
        <AboutScreenContentPart4 />
        <View className="bg-card border border-border/50 rounded-md overflow-hidden mb-6">
          {/* The same life cycle as the dialog, in one row: what is happening,
              and the one button that moves it on. */}
          <AboutScreenContentPart5 state={state} />

          {(phase === "available" ||
            phase === "ready" ||
            phase === "error") && (
            <View className="flex-row gap-3 px-5 pb-5">
              <Button
                className="flex-1 min-h-11 rounded-md"
                onPress={() => {
                  if (phase === "available") void startDownload();
                  else if (phase === "ready") void installUpdate(() => {});
                  else void checkForUpdates(true);
                }}
              >
                <Text className="text-[15px] leading-[22px] font-bold text-primary-foreground">
                  {phase === "available"
                    ? `Download ${sizeLabel(remoteSize)}`
                    : phase === "ready"
                      ? "Install now"
                      : "Try again"}
                </Text>
              </Button>
            </View>
          )}
        </View>

        <AboutScreenContentPart3 state={state} />
      </ScrollView>
    </View>
  );
};
