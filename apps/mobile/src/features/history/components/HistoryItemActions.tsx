import { CheckCircle, Play, Trash2 } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PRIMARY } from "@/lib/colors";

interface HistoryItemActionsProps {
  title: string;
  episodeLabel?: string;
  watched: boolean;
  showResume?: boolean;
  resuming?: boolean;
  onResume: () => void;
  onMarkWatched: () => void;
  onDelete: () => void;
}

export const HistoryItemActions: React.FC<HistoryItemActionsProps> = ({
  title,
  episodeLabel,
  watched,
  showResume,
  resuming,
  onResume,
  onMarkWatched,
  onDelete,
}) => {
  const resumeLabel = episodeLabel
    ? `Resume ${title} ${episodeLabel}`
    : `Resume ${title}`;

  return (
    <View className="items-center justify-start gap-2">
      {showResume && !watched && (
        <HelpTouchable
          help={HELP.historyResume}
          onPress={onResume}
          disabled={resuming}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={resumeLabel}
          accessibilityState={{ busy: resuming, disabled: resuming }}
          className="size-11 rounded-md bg-primary/15 items-center justify-center"
        >
          {resuming ? (
            <ActivityIndicator size="small" color={PRIMARY} />
          ) : (
            <Icon as={Play} size={15} className="text-primary fill-primary" />
          )}
        </HelpTouchable>
      )}
      {!watched && (
        <HelpTouchable
          help={HELP.historyWatched}
          onPress={onMarkWatched}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Mark ${title} as watched`}
          className="size-9 rounded-md bg-muted/70 items-center justify-center"
        >
          <Icon as={CheckCircle} size={16} className="text-muted-foreground" />
        </HelpTouchable>
      )}
      <HelpTouchable
        help={HELP.historyDelete}
        onPress={onDelete}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${title} from watch history`}
        className="size-9 rounded-md border border-primary/20 bg-primary/10 items-center justify-center"
      >
        <Icon as={Trash2} size={15} className="text-primary/70" />
      </HelpTouchable>
    </View>
  );
};
