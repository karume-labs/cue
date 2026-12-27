import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Square,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { formatTime } from "@/lib/format";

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

  return (
    <View className="absolute right-4 bottom-32 items-end">
      <View className="flex-row items-center gap-2 rounded-md border border-border/60 bg-card/95 px-3 py-2">
        <View
          className={`size-2.5 rounded-md ${paused ? "bg-muted-foreground" : "bg-destructive"}`}
        />

        <HelpTouchable
          onPress={onOpen}
          help={HELP.recordingOpen}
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
        </HelpTouchable>

        {expanded && (
          <>
            <HelpTouchable
              onPress={onTogglePause}
              help={HELP.recordingPlayPause(paused)}
              accessibilityRole="button"
              accessibilityLabel={
                paused ? "Resume the recording" : "Pause the recording"
              }
              className="size-9 items-center justify-center rounded-md bg-muted"
            >
              <Icon
                as={paused ? Play : Pause}
                size={16}
                className="text-foreground"
              />
            </HelpTouchable>
            <HelpTouchable
              onPress={onDiscard}
              help={HELP.recordingDiscard}
              accessibilityRole="button"
              accessibilityLabel="Discard the recording"
              className="size-9 items-center justify-center rounded-md border border-primary/20 bg-primary/10"
            >
              <Icon as={X} size={15} className="text-primary/70" />
            </HelpTouchable>
            <HelpTouchable
              onPress={onStop}
              help={HELP.recordingStop}
              accessibilityRole="button"
              accessibilityLabel="Stop the recording and open the clip"
              className="size-10 items-center justify-center rounded-md bg-primary"
            >
              <Icon as={Square} size={18} className="text-primary-foreground" />
            </HelpTouchable>
          </>
        )}

        <HelpTouchable
          onPress={() => setExpanded((value) => !value)}
          help={HELP.recordingExpand(expanded)}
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
        </HelpTouchable>
      </View>
    </View>
  );
};

export default RecordingPill;
