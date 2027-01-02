import { AlertCircle } from "lucide-react-native";
import type { ReactNode } from "react";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { router } from "@/lib/navigation";
import { isTmdbKeyError } from "@/services/tmdb/errors";

interface BrowseMoviesGridErrorProps {
  Header?: ReactNode;
  errorMessage?: string;
  fallbackHeight: number;
  onRetry?: () => void;
}

const openTmdbSettings = () => {
  router.push({
    pathname: "/settings",
    params: { focus: "tmdb-key", flash: String(Date.now()) },
  });
};

const openTmdbGuide = () => {
  router.push("/tmdb-guide");
};

export const BrowseMoviesGridError = ({
  Header,
  errorMessage,
  fallbackHeight,
  onRetry,
}: BrowseMoviesGridErrorProps) => {
  const keyError = isTmdbKeyError(errorMessage);
  return (
    <View style={{ flex: 1, minHeight: fallbackHeight }}>
      {Header}
      <View
        className="items-center justify-center gap-4 px-8"
        style={{ flex: 1, minHeight: fallbackHeight }}
      >
        <Icon as={AlertCircle} size={40} className="text-primary" />
        <Text className="text-foreground font-bold text-[22px] leading-[28px] text-center">
          Could not load titles
        </Text>
        <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
          {keyError
            ? "Cue needs a TMDB key to load movies and shows. Add one in Settings to get started."
            : (errorMessage ?? "Check your connection and try again.")}
        </Text>
        {keyError ? (
          <View className="mt-2 w-full max-w-xs gap-3 self-center">
            <View className="w-full flex-row items-stretch gap-3">
              {onRetry && (
                <TouchableOpacity
                  onPress={onRetry}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading titles"
                  testID="tmdb-key-retry"
                  className="min-h-12 flex-1 items-center justify-center rounded-md border border-border/60 px-3"
                >
                  <Text className="text-foreground font-semibold">Retry</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={openTmdbSettings}
                accessibilityRole="button"
                accessibilityLabel="Open settings to add a TMDB API key"
                testID="tmdb-key-settings-cta"
                className={`min-h-12 ${
                  onRetry ? "flex-[1.5]" : "flex-1"
                } items-center justify-center rounded-md bg-primary px-4`}
              >
                <Text className="text-primary-foreground font-bold">
                  Open Settings
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              onPress={openTmdbGuide}
              accessibilityRole="button"
              accessibilityLabel="Not sure what to do? Open the TMDB key guide"
              testID="tmdb-key-guide-cta"
              className="min-h-12 w-full items-center justify-center rounded-md border border-border/60 px-3"
            >
              <Text className="text-foreground font-semibold">
                Not sure what to do?
              </Text>
            </TouchableOpacity>
          </View>
        ) : onRetry ? (
          <TouchableOpacity
            onPress={onRetry}
            accessibilityRole="button"
            accessibilityLabel="Retry loading titles"
            testID="tmdb-key-retry"
            className="bg-primary rounded-md px-6 py-3 mt-2"
          >
            <Text className="text-primary-foreground font-bold">Retry</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};
