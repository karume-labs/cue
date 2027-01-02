import { FolderOpen, Server } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { SourceRowActions } from "@/features/settings/components/SourceRowActions";
import { statusLabel } from "@/services/sources/validate-source";
import type { MediaSource } from "@/stores/sources-store";

interface SourceRowProps {
  source: MediaSource;
  busy: boolean;
  onCheck: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onPlay: () => void;
  onBrowse: () => void;
}

export const SourceRow: React.FC<SourceRowProps> = ({
  source,
  busy,
  onCheck,
  onEdit,
  onRemove,
  onPlay,
  onBrowse,
}) => (
  <View className="rounded-md border border-border/60 bg-muted/20 p-3 gap-2">
    <View className="flex-row items-center gap-2">
      <Icon
        as={source.kind === "file" ? FolderOpen : Server}
        size={16}
        className="text-primary"
      />
      <Text
        numberOfLines={1}
        className="text-foreground text-[15px] leading-[22px] font-semibold flex-1"
      >
        {source.name}
      </Text>
      <View
        className={`px-2 py-0.5 rounded-md border ${
          source.status === "ok"
            ? "bg-primary/15 border-primary/40"
            : source.status === "error"
              ? "bg-foreground/15 border-foreground/30"
              : "bg-muted border-border/60"
        }`}
      >
        <Text
          className={`text-[11px] leading-[14px] font-bold ${
            source.status === "ok"
              ? "text-primary"
              : source.status === "error"
                ? "text-foreground"
                : "text-muted-foreground"
          }`}
        >
          {statusLabel(source.status)}
        </Text>
      </View>
    </View>

    <Text
      numberOfLines={1}
      className="text-muted-foreground text-[13px] leading-[18px]"
    >
      {source.uri}
    </Text>
    {source.statusMessage && (
      <Text
        className={`text-[13px] leading-[18px] ${
          source.status === "error"
            ? "text-foreground"
            : "text-muted-foreground"
        }`}
      >
        {source.statusMessage}
      </Text>
    )}

    <SourceRowActions
      source={source}
      busy={busy}
      onCheck={onCheck}
      onEdit={onEdit}
      onRemove={onRemove}
      onPlay={onPlay}
      onBrowse={onBrowse}
    />
  </View>
);
