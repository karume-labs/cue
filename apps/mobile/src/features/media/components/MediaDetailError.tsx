import { router } from "expo-router";
import { AlertCircle, ChevronLeft } from "lucide-react-native";
import { ScrollView, StatusBar, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

// A failed fetch is not a slow fetch. The skeleton would keep pulsing and
// promise content that is never coming, so the page says what happened and
// offers the one action that can fix it. The back button stays, so a dead
// page can still be left.
export const MediaDetailError = ({
  onRetry,
  isRetrying = false,
}: {
  onRetry: () => void;
  isRetrying?: boolean;
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <HelpTouchable
        help={HELP.back}
        onPress={() => router.back()}
        className="absolute left-4 size-10 bg-background/40 items-center justify-center rounded-md border border-border/10"
        style={{ top: insets.top + 12, zIndex: 10 }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Icon as={ChevronLeft} size={20} className="text-foreground" />
      </HelpTouchable>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="flex-1 items-center justify-center gap-4 px-8 pt-32 pb-16">
          <Icon as={AlertCircle} size={40} className="text-destructive" />
          <Text className="text-foreground font-bold text-[22px] leading-[28px] text-center">
            Could not load this title
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            Check your connection and try again.
          </Text>
          <TouchableOpacity
            onPress={onRetry}
            disabled={isRetrying}
            className="bg-primary rounded-md px-6 py-3 mt-2"
            accessibilityRole="button"
            accessibilityLabel="Retry loading this title"
          >
            <Text className="text-primary-foreground font-bold">
              {isRetrying ? "Retrying…" : "Retry"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default MediaDetailError;
