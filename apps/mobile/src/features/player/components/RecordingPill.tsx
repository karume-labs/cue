import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Square,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { LongPressTip } from "@/components/ui/long-press-tip";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";
import { useLongPressTip } from "@/lib/hooks/useLongPressTip";

interface RecordingPillProps {
  /** How much has played since the recording started, in seconds. */
  elapsed: number;
  /** True while the picture is paused, which also pauses the recording. */
  paused: boolean;
  onTogglePause: () => void;
  /** Opens the editor, with the end already at the current moment. */
  onStop: () => void;
  /** Throws the whole recording away. The player asks first. */
  onDiscard: () => void;
  onOpen: () => void;
}

// The recording keeps going when its sheet is minimised, so the match stays
// watchable. This pill is the proof that it is still running and the only place
// the small controls live: pause, stop, or throw it away.
export const RecordingPill = ({
  elapsed,
  paused,
  onTogglePause,
  onStop,
  onDiscard,
  onOpen,
}: RecordingPillProps) => {
  const [expanded, setExpanded] = useState(false);
  const { tip, showTip } = useLongPressTip();

  return (
    <View className="absolute right-4 bottom-32 items-end">
      <View className="flex-row items-center gap-2 rounded-full border border-border/60 bg-card/95 px-3 py-2">
        <View
          className={`size-2.5 rounded-full ${paused ? "bg-muted-foreground" : "bg-destructive"}`}
        />

        <TouchableOpacity
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Open the recording, ${formatTime(elapsed)} so far`}
          className="min-w-16"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
            {paused ? "Paused" : "Recording"}
          </Text>
          <Text className="text-[15px] leading-[20px] font-bold text-foreground tabular-nums">
            {formatTime(elapsed)}
          </Text>
        </TouchableOpacity>

        {expanded && (
          <>
            <TouchableOpacity
              onPress={onTogglePause}
              onLongPress={() =>
                showTip(paused ? "Resume recording" : "Pause recording")
              }
              accessibilityRole="button"
              accessibilityLabel={
                paused ? "Resume the recording" : "Pause the recording"
              }
              className="size-9 items-center justify-center rounded-full bg-muted"
            >
              <Icon
                as={paused ? Play : Pause}
                size={16}
                className="text-foreground"
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onStop}
              onLongPress={() => showTip("Stop recording")}
              accessibilityRole="button"
              accessibilityLabel="Stop the recording and open the clip"
              className="size-9 items-center justify-center rounded-full bg-primary"
            >
              <Icon as={Square} size={16} className="text-primary-foreground" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onDiscard}
              onLongPress={() => showTip("Discard recording")}
              accessibilityRole="button"
              accessibilityLabel="Discard the recording"
              className="size-9 items-center justify-center rounded-full bg-muted"
            >
              <Icon as={X} size={16} className="text-muted-foreground" />
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          onPress={() => setExpanded((value) => !value)}
          onLongPress={() =>
            showTip(
              expanded ? "Hide recording controls" : "Show recording controls",
            )
          }
          accessibilityRole="button"
          accessibilityLabel={
            expanded
              ? "Hide the recording controls"
              : "Show the recording controls"
          }
          className="size-7 items-center justify-center"
        >
          <Icon
            as={expanded ? ChevronDown : ChevronUp}
            size={16}
            className="text-muted-foreground"
          />
        </TouchableOpacity>
      </View>
      <LongPressTip
        tip={tip}
        className="right-0"
        style={{ bottom: "100%", marginBottom: 8 }}
      />
    </View>
  );
};

export default RecordingPill;
