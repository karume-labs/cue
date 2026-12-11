import { Minus, Play, Plus, RotateCcw, Scissors, X } from "lucide-react-native";
import type React from "react";
import { TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";

interface ClipBarProps {
  startSeconds: number;
  endSeconds: number | null;
  /** Length of the video, so the marks stay inside it. */
  duration: number;
  exporting?: boolean;
  /** True while the clip plays back as a preview. */
  previewing?: boolean;
  message?: string | null;
  onAdjustStart: (delta: number) => void;
  onAdjustEnd: (delta: number) => void;
  onMarkEnd: () => void;
  onPreview: () => void;
  onExport: () => void;
  onCancel: () => void;
}

const STEPS = [-5, -1, 1, 5];

// Clip editor in the player. It sits at the bottom like a sheet, not over the
// picture, so the video stays in view while the range is set and played back.
// The user marks the start with the Clip button, marks the end here, checks
// the result with Preview, then exports. (G1)
const ClipBar: React.FC<ClipBarProps> = ({
  startSeconds,
  endSeconds,
  duration,
  exporting = false,
  previewing = false,
  message,
  onAdjustStart,
  onAdjustEnd,
  onMarkEnd,
  onPreview,
  onExport,
  onCancel,
}) => {
  const insets = useSafeAreaInsets();
  const length =
    endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;
  const canExport = endSeconds != null && !exporting;

  return (
    <View
      className="absolute left-0 right-0 bottom-0 z-50 rounded-t-xl border-t border-white/15 bg-black/85 px-4 pt-3"
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Icon as={Scissors} size={14} className="text-white" />
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            Clip · {formatTime(startSeconds)}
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

      {/* Start and end can be nudged after they are set, so a small slip does
          not mean starting the clip again. */}
      <View className="flex-row items-center justify-between mt-2">
        <Text className="text-white/60 text-[13px] leading-[18px] w-10">
          Start
        </Text>
        <Text className="text-white text-[13px] leading-[18px] font-semibold flex-1 text-center">
          {formatTime(startSeconds)}
        </Text>
        <View className="flex-row gap-1">
          {STEPS.map((step) => (
            <TouchableOpacity
              key={`start-${step}`}
              onPress={() => onAdjustStart(step)}
              accessibilityLabel={`Move start ${step > 0 ? "forward" : "back"} ${Math.abs(step)} seconds`}
              className="size-8 rounded-xs bg-white/10 items-center justify-center"
            >
              <Text className="text-white text-[11px] leading-[14px] font-semibold">
                {step > 0 ? `+${step}` : step}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View className="flex-row items-center justify-between mt-1.5">
        <Text className="text-white/60 text-[13px] leading-[18px] w-10">
          End
        </Text>
        <Text className="text-white text-[13px] leading-[18px] font-semibold flex-1 text-center">
          {endSeconds != null ? formatTime(endSeconds) : "Not set"}
        </Text>
        <View className="flex-row gap-1">
          {STEPS.map((step) => (
            <TouchableOpacity
              key={`end-${step}`}
              onPress={() => onAdjustEnd(step)}
              disabled={endSeconds == null}
              accessibilityLabel={`Move end ${step > 0 ? "forward" : "back"} ${Math.abs(step)} seconds`}
              className={`size-8 rounded-xs items-center justify-center ${endSeconds == null ? "bg-white/5" : "bg-white/10"}`}
            >
              <Text
                className={`text-[11px] leading-[14px] font-semibold ${endSeconds == null ? "text-white/30" : "text-white"}`}
              >
                {step > 0 ? `+${step}` : step}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {length != null && (
        <Text className="text-white/60 text-[13px] leading-[18px] mt-1.5 text-center">
          Length {formatTime(length)}
          {duration > 0 ? ` · video ${formatTime(duration)}` : ""}
        </Text>
      )}
      {message && (
        <Text
          className="text-white/80 text-[13px] leading-[18px] mt-1 text-center"
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      )}

      <View className="flex-row gap-2 mt-2">
        <TouchableOpacity
          onPress={onPreview}
          disabled={endSeconds == null || exporting}
          accessibilityLabel={
            previewing ? "Stop the preview" : "Preview the clip"
          }
          className={`flex-1 h-9 rounded-xl flex-row items-center justify-center gap-1.5 ${endSeconds == null || exporting ? "bg-white/10" : "bg-white/15"}`}
        >
          <Icon
            as={previewing ? RotateCcw : Play}
            size={13}
            className="text-white"
          />
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            {previewing ? "Previewing" : "Preview"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onMarkEnd}
          disabled={exporting}
          accessibilityLabel="Mark the end here"
          className="flex-1 h-9 rounded-xl bg-white/15 items-center justify-center"
        >
          <Text className="text-white text-[13px] leading-[18px] font-semibold">
            Mark end
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onExport}
          disabled={!canExport}
          accessibilityLabel="Export the clip"
          className={`flex-1 h-9 rounded-xl items-center justify-center ${canExport ? "bg-primary" : "bg-white/10"}`}
        >
          <Text className="text-white text-[13px] leading-[18px] font-bold">
            {exporting ? "Saving…" : "Export"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* A quiet hint about the two ways to set the end. */}
      <View className="flex-row items-center justify-center gap-2 mt-2 opacity-60">
        <Icon as={Minus} size={10} className="text-white" />
        <Text className="text-white text-[11px] leading-[14px]">
          Nudge the marks, or tap Mark end while it plays
        </Text>
        <Icon as={Plus} size={10} className="text-white" />
      </View>
    </View>
  );
};

export default ClipBar;
