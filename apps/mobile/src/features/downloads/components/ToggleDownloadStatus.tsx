import { Pause, Play } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useThemeColors } from "@/lib/useThemeColors";
import { cn } from "@/lib/utils";

interface ToggleDownloadStatusProps {
  isAllPaused: boolean;
  onToggle: () => void;
  /** True while a pause-all or resume-all pass is still running. */
  busy?: boolean;
  /** Room kept under the button, so it stays above the tab bar. */
  bottom?: number;
}

const ToggleDownloadStatus = ({
  isAllPaused,
  onToggle,
  busy = false,
  bottom = 32,
}: ToggleDownloadStatusProps) => {
  const colors = useThemeColors();
  const label = isAllPaused ? "Resume all" : "Pause all";

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onToggle}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      className={cn(
        "absolute right-5 min-h-12 flex-row items-center gap-2 rounded-full border px-4 shadow-lg",
        isAllPaused ? "bg-primary border-primary" : "bg-card border-border",
        busy && "opacity-70",
      )}
      style={{
        bottom,
        elevation: 6,
        shadowOpacity: 0.3,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      }}
    >
      {busy ? (
        <ActivityIndicator
          size="small"
          color={isAllPaused ? colors.primaryForeground : colors.foreground}
        />
      ) : (
        <Icon
          as={isAllPaused ? Play : Pause}
          size={18}
          className={
            isAllPaused
              ? "text-primary-foreground fill-primary-foreground"
              : "text-foreground"
          }
        />
      )}
      <Text
        className={cn(
          "text-[15px] leading-[22px] font-semibold",
          isAllPaused ? "text-primary-foreground" : "text-foreground",
        )}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default ToggleDownloadStatus;
