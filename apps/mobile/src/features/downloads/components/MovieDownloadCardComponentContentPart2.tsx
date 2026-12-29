import { Download, Play, Trash2 } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useMovieDownloadCardComponentState } from "@/features/downloads/components/MovieDownloadCardComponentState";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PRIMARY } from "@/lib/colors";
import { cn } from "@/lib/utils";

interface MovieDownloadCardComponentContentPart2Props {
  state: ReturnType<typeof useMovieDownloadCardComponentState>;
}

export const MovieDownloadCardComponentContentPart2 = ({
  state,
}: MovieDownloadCardComponentContentPart2Props) => {
  const {
    exporting,
    iconButtonClass,
    id,
    movie,
    onExport,
    playLocal,
    setConfirmRemove,
  } = state;
  return (
    <>
      <HelpTouchable
        help={HELP.downloadRemove}
        onPress={() => setConfirmRemove(true)}
        accessibilityRole="button"
        accessibilityLabel="Remove this download"
        className={cn(iconButtonClass, "bg-primary/10 border-primary/20")}
      >
        <Icon as={Trash2} size={16} className="text-primary/70" />
      </HelpTouchable>
      {onExport && (
        <HelpTouchable
          help={HELP.downloadSaveGallery}
          onPress={() => onExport(id)}
          disabled={exporting}
          accessibilityLabel="Save to gallery"
          accessibilityState={{
            busy: exporting,
            disabled: exporting,
          }}
          className={cn(iconButtonClass, "bg-primary/10 border-primary/20")}
        >
          {exporting ? (
            <ActivityIndicator size="small" color={PRIMARY} />
          ) : (
            <Icon as={Download} size={16} className="text-primary" />
          )}
        </HelpTouchable>
      )}
      <TouchableOpacity
        onPress={playLocal}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Play ${movie.title} offline`}
        className="h-10 flex-row items-center gap-1.5 rounded-md bg-primary px-4"
      >
        <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
          Play
        </Text>
        <Icon
          as={Play}
          size={15}
          className="text-primary-foreground fill-primary-foreground"
        />
      </TouchableOpacity>
    </>
  );
};
