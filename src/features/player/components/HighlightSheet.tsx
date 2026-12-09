import { useState } from "react";
import { Modal, TextInput, TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/text";
import { formatTime } from "@/lib/format";

interface HighlightSheetProps {
  visible: boolean;
  timeSeconds: number;
  episodeLabel?: string | null;
  onClose: () => void;
  onSave: (note: string) => void;
}

// Small note editor shown from the player's highlight button. Keeps the
// timestamp of the tap so the saved moment is exact.
export const HighlightSheet: React.FC<HighlightSheetProps> = ({
  visible,
  timeSeconds,
  episodeLabel,
  onClose,
  onSave,
}) => {
  const [note, setNote] = useState("");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center px-6">
        <View className="w-full bg-card border border-border rounded-lg p-5">
          <Text className="text-foreground font-bold text-base">
            Save highlight
          </Text>
          <Text className="text-muted-foreground text-xs mt-1">
            {episodeLabel ? `${episodeLabel} · ` : ""}
            {formatTime(timeSeconds)}
          </Text>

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
              <Text className="text-foreground text-sm font-semibold">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onSave(note.trim());
                setNote("");
              }}
              className="px-4 py-2 rounded-xl bg-primary"
            >
              <Text className="text-primary-foreground text-sm font-bold">
                Save
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
