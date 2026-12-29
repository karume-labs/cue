import { ChevronLeft } from "lucide-react-native";
import { ScrollView, StatusBar, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { AttributionsScreenContentPart3 } from "@/features/settings/components/AttributionsScreenContentPart3";
import type { useAttributionsScreenState } from "@/features/settings/components/use-attributions-screen-state";
import { router } from "@/lib/navigation";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface AttributionsScreenContentProps {
  state: ReturnType<typeof useAttributionsScreenState>;
}

export const AttributionsScreenContent = ({
  state,
}: AttributionsScreenContentProps) => {
  const { insets } = state;
  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top", "left", "right"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <HelpTouchable
            help={HELP.back}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </HelpTouchable>
          <Text variant="title" className="text-foreground">
            Karume Labs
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
          paddingTop: 12,
          // No tab bar on this page, so the same bottom room its sibling
          // pages use is enough.
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <AttributionsScreenContentPart3 state={state} />

        <Text className="text-[13px] leading-[18px] text-muted-foreground/70 mt-4">
          Credits never appear while you are watching, scrolling or typing, and
          they never push the screen around. They are links to my own projects.
          No tracking, and the only requests are for the list and its icons.
        </Text>
      </ScrollView>
    </View>
  );
};
