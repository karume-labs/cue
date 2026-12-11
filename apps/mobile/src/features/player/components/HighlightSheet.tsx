import { useEffect, useState } from "react";
import { Modal, TextInput, TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";
import { useOverlayRegistration } from "@/lib/overlayGate";

interface HighlightSheetProps {
  visible: boolean;
  /** Where the highlight starts: the moment of the tap. */
  startSeconds: number;
  /** Suggested end, when the player already has one. */
  endSeconds?: number | null;
  duration: number;
  episodeLabel?: string | null;
  onClose: () => void;
  onSave: (startSeconds: number, endSeconds: number, note: string) => void;
}

const DEFAULT_LENGTH = 15;
const STEPS = [-5, -1, 1, 5];

// Note editor shown from the player's highlight button. The highlight is a
// range: the start is the moment of the tap, and the end is picked here with
// the steppers, like a clip. Both times stay inside the video.
export const HighlightSheet: React.FC<HighlightSheetProps> = ({
  visible,
  startSeconds,
  endSeconds,
  duration,
  episodeLabel,
  onClose,
  onSave,
}) => {
  useOverlayRegistration(visible);
  const [note, setNote] = useState("");
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);

  const limit = duration > 0 ? duration : startSeconds + DEFAULT_LENGTH;

  useEffect(() => {
    if (!visible) return;
    const nextStart = Math.max(0, Math.min(startSeconds, limit));
    const wanted =
      endSeconds != null && endSeconds > nextStart
        ? endSeconds
        : nextStart + DEFAULT_LENGTH;
    setStart(nextStart);
    setEnd(Math.min(limit, Math.max(nextStart + 1, wanted)));
  }, [visible, startSeconds, endSeconds, limit]);

  const shift = (which: "start" | "end", delta: number) => {
    if (which === "start") {
      const next = Math.max(0, Math.min(start + delta, end - 1));
      setStart(next);
      return;
    }
    setEnd(Math.max(start + 1, Math.min(limit, end + delta)));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* A panel at the bottom, not a box in the middle: the picture stays in
          view behind it while the range and the note are edited. */}
      <View className="flex-1 justify-end bg-black/40">
        <View className="w-full bg-card border-t border-border rounded-t-xl p-5 pb-8">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            Save highlight
          </Text>
          <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
            {episodeLabel ? `${episodeLabel} · ` : ""}
            {formatTime(start)} → {formatTime(end)} · {formatTime(end - start)}
          </Text>

          {(
            [
              ["start", "From", start],
              ["end", "To", end],
            ] as const
          ).map(([which, label, value]) => (
            <View
              key={which}
              className="flex-row items-center justify-between mt-3"
            >
              <Text className="text-muted-foreground text-[13px] leading-[18px] w-10">
                {label}
              </Text>
              <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
                {formatTime(value)}
              </Text>
              <View className="flex-row gap-1">
                {STEPS.map((step) => (
                  <TouchableOpacity
                    key={`${which}-${step}`}
                    onPress={() => shift(which, step)}
                    accessibilityLabel={`${label} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
                    className="size-8 rounded-xs bg-muted border border-border/60 items-center justify-center"
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      {step > 0 ? `+${step}` : step}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="What happens here?"
            placeholderTextColor="#A1A1AA"
            multiline
            className="mt-4 bg-muted border border-border/60 rounded-xl px-3 py-2 text-foreground min-h-24"
            style={{ textAlignVertical: "top" }}
            accessibilityLabel="Highlight note"
          />

          <View className="flex-row justify-end gap-2 mt-4">
            <TouchableOpacity
              onPress={() => {
                setNote("");
                onClose();
              }}
              className="px-4 py-2 rounded-xl border border-border"
            >
              <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onSave(start, end, note.trim());
                setNote("");
              }}
              className="px-4 py-2 rounded-xl bg-primary"
            >
              <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
