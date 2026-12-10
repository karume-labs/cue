import { Highlighter, X } from "lucide-react-native";
import type React from "react";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";

interface HighlightBarProps {
  startSeconds: number;
  endSeconds: number | null;
  message?: string | null;
  onMarkEnd: () => void;
  onCancel: () => void;
}

// Highlight mode bar in the player. The user marks the start with the
// Highlight button, keeps watching (or seeks), then marks the end here. The
// note sheet opens with that range, so it can still be nudged. Same idea as
// the clip bar.
const HighlightBar: React.FC<HighlightBarProps> = ({
  startSeconds,
  endSeconds,
  message,
  onMarkEnd,
  onCancel,
}) => {
  const length =
    endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;

  return (
    <View className="absolute left-3 right-3 top-16 z-50 rounded-xl border border-white/20 bg-black/75 px-3 py-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Icon as={Highlighter} size={14} className="text-white" />
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            Highlight · from {formatTime(startSeconds)}
            {endSeconds != null ? ` → ${formatTime(endSeconds)}` : " → …"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onCancel}
          accessibilityLabel="Cancel highlight"
          className="p-1"
        >
          <Icon as={X} size={14} className="text-white/70" />
        </TouchableOpacity>
      </View>

      {length != null && (
        <Text className="text-white/60 text-[13px] leading-[18px] mt-1">
          Length {formatTime(length)}
        </Text>
      )}
      {message && (
        <Text className="text-white/80 text-[13px] leading-[18px] mt-1">
          {message}
        </Text>
      )}

      <TouchableOpacity
        onPress={onMarkEnd}
        className="h-8 rounded-xl bg-white/15 items-center justify-center mt-2"
        accessibilityLabel="Mark the end of the highlight here"
      >
        <Text className="text-white text-[13px] leading-[18px] font-semibold">
          Mark end here
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default HighlightBar;
