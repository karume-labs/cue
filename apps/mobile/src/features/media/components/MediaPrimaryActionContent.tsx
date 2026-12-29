import { CalendarClock, Download, Play } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useMediaPrimaryActionState } from "@/features/media/components/MediaPrimaryActionState";
import { PRIMARY } from "@/lib/colors";

interface MediaPrimaryActionContentProps {
  state: ReturnType<typeof useMediaPrimaryActionState>;
}

export const MediaPrimaryActionContent = ({
  state,
}: MediaPrimaryActionContentProps) => {
  const {
    colors,
    isDownloadLoading,
    isPlayLoading,
    onDownloadPress,
    onPrimaryPlay,
    playDisabled,
    playLabel,
  } = state;
  return (
    <View className="flex-1 flex-row gap-3">
      <TouchableOpacity
        onPress={onDownloadPress}
        disabled={isPlayLoading || isDownloadLoading}
        accessibilityRole="button"
        accessibilityLabel="Download"
        accessibilityState={{
          busy: Boolean(isDownloadLoading),
          disabled: Boolean(isPlayLoading || isDownloadLoading),
        }}
        className="h-12 flex-1 flex-row items-center justify-center gap-2 bg-muted rounded-md"
      >
        {isDownloadLoading ? (
          <ActivityIndicator size="small" color={PRIMARY} />
        ) : (
          <>
            <Text className="text-foreground font-bold text-[17px] leading-[24px]">
              Download
            </Text>
            <Icon as={Download} size={20} className="text-foreground" />
          </>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        onPress={playDisabled ? undefined : onPrimaryPlay}
        disabled={isPlayLoading || isDownloadLoading || playDisabled}
        accessibilityRole="button"
        accessibilityLabel={playLabel ?? "Watch Now"}
        accessibilityState={{
          busy: Boolean(isPlayLoading),
          disabled: Boolean(isPlayLoading || isDownloadLoading || playDisabled),
        }}
        className={`h-12 flex-[1.5] flex-row items-center justify-center gap-2 rounded-md ${playDisabled ? "bg-muted" : "bg-primary"}`}
      >
        {isPlayLoading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <>
            <Text
              className={`font-bold text-[17px] leading-[24px] ${playDisabled ? "text-muted-foreground" : "text-primary-foreground"}`}
            >
              {playLabel ?? "Watch Now"}
            </Text>
            <Icon
              as={playDisabled ? CalendarClock : Play}
              size={20}
              className={
                playDisabled
                  ? "text-muted-foreground"
                  : "text-primary-foreground fill-primary-foreground"
              }
            />
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};
