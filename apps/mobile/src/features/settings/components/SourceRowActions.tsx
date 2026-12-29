import { Check, FolderSearch, Pencil, Play, Trash2 } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { PRIMARY } from "@/lib/colors";
import type { MediaSource } from "@/stores/sources-store";

interface SourceRowActionsProps {
  source: MediaSource;
  busy: boolean;
  onCheck: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onPlay: () => void;
  onBrowse: () => void;
}

export const SourceRowActions: React.FC<SourceRowActionsProps> = ({
  source,
  busy,
  onCheck,
  onEdit,
  onRemove,
  onPlay,
  onBrowse,
}) => (
  <View className="flex-row items-center gap-2">
    <TouchableOpacity
      onPress={onCheck}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={`Check ${source.name}`}
      accessibilityState={{ busy, disabled: busy }}
      className="size-10 rounded-md bg-muted border border-border/60 items-center justify-center"
    >
      {busy ? (
        <ActivityIndicator size="small" color={PRIMARY} />
      ) : (
        <Icon as={Check} size={16} className="text-foreground" />
      )}
    </TouchableOpacity>
    <TouchableOpacity
      onPress={onEdit}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${source.name}`}
      className="size-10 rounded-md bg-muted border border-border/60 items-center justify-center"
    >
      <Icon as={Pencil} size={15} className="text-foreground" />
    </TouchableOpacity>
    <TouchableOpacity
      onPress={onRemove}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${source.name}`}
      className="size-10 rounded-md border border-primary/20 bg-primary/10 items-center justify-center"
    >
      <Icon as={Trash2} size={15} className="text-primary/70" />
    </TouchableOpacity>
    {source.kind === "file" ? (
      <TouchableOpacity
        onPress={onPlay}
        accessibilityRole="button"
        accessibilityLabel={`Play ${source.name}`}
        className="min-h-10 flex-1 px-3 rounded-md bg-primary flex-row items-center justify-center gap-1.5"
      >
        <Text
          numberOfLines={1}
          className="text-primary-foreground text-[13px] leading-[18px] font-bold"
        >
          Play
        </Text>
        <Icon as={Play} size={14} className="text-primary-foreground" />
      </TouchableOpacity>
    ) : (
      <TouchableOpacity
        onPress={onBrowse}
        accessibilityRole="button"
        accessibilityLabel={`Browse ${source.name}`}
        className="min-h-10 flex-1 px-3 rounded-md bg-primary flex-row items-center justify-center gap-1.5"
      >
        <Text
          numberOfLines={1}
          className="text-primary-foreground text-[13px] leading-[18px] font-bold"
        >
          Browse
        </Text>
        <Icon as={FolderSearch} size={14} className="text-primary-foreground" />
      </TouchableOpacity>
    )}
  </View>
);
