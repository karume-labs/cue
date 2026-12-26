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
}

// Header button on the downloads list: one tap pauses or resumes every
// active download. It sits beside the tabs, so it never covers a row.
const ToggleDownloadStatus = ({
  isAllPaused,
  onToggle,
  busy = false,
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
        "min-h-10 min-w-12 flex-row items-center justify-center gap-1.5 rounded-md border px-3",
        isAllPaused ? "bg-primary border-primary" : "bg-card border-border",
        busy && "opacity-70",
      )}
    >
      {busy ? (
        <ActivityIndicator
          size="small"
          color={isAllPaused ? colors.primaryForeground : colors.primary}
        />
      ) : (
        <>
          <Icon
            as={isAllPaused ? Play : Pause}
            size={15}
            className={
              isAllPaused
                ? "text-primary-foreground fill-primary-foreground"
                : "text-foreground"
            }
          />
          <Text
            className={cn(
              "text-[13px] leading-[18px] font-semibold",
              isAllPaused ? "text-primary-foreground" : "text-foreground",
            )}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

export default ToggleDownloadStatus;
