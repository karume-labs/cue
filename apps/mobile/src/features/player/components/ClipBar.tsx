import { Scissors, X } from "lucide-react-native";
import type React from "react";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";

interface ClipBarProps {
  startSeconds: number;
  endSeconds: number | null;
  exporting?: boolean;
  message?: string | null;
  onMarkEnd: () => void;
  onExport: () => void;
  onCancel: () => void;
}

// Clip mode bar in the player. The user marks the start with the Clip button,
// keeps watching (or seeks), marks the end here, then exports. (G1)
const ClipBar: React.FC<ClipBarProps> = ({
  startSeconds,
  endSeconds,
  exporting = false,
  message,
  onMarkEnd,
  onExport,
  onCancel,
}) => {
  const length =
    endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;

  return (
    <View className="absolute left-3 right-3 top-16 z-50 rounded-xl border border-white/20 bg-black/75 px-3 py-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Icon as={Scissors} size={14} className="text-white" />
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            Clip · start {formatTime(startSeconds)}
            {endSeconds != null ? ` → ${formatTime(endSeconds)}` : " → …"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onCancel}
          accessibilityLabel="Cancel clip"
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

      <View className="flex-row gap-2 mt-2">
        <TouchableOpacity
          onPress={onMarkEnd}
          disabled={exporting}
          className="flex-1 h-8 rounded-xl bg-white/15 items-center justify-center"
        >
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            Mark end here
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onExport}
          disabled={endSeconds == null || exporting}
          className={`flex-1 h-8 rounded-xl items-center justify-center ${endSeconds == null || exporting ? "bg-white/10" : "bg-primary"}`}
        >
          <Text className="text-white text-[13px] leading-[18px] font-bold">
            {exporting ? "Exporting…" : "Export clip"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ClipBar;
