import { Minus, Plus } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import type { useSubtitleSheetState } from "@/features/player/components/SubtitleSheetState";
import { IconCheck } from "@/features/player/components/SubtitleSheetState";
import { FOREGROUND } from "@/lib/colors";

interface SubtitleSheetContentPart2Props {
  state: ReturnType<typeof useSubtitleSheetState>;
}

export const SubtitleSheetContentPart2 = ({
  state,
}: SubtitleSheetContentPart2Props) => {
  const {
    delay,
    enabled,
    formatDelay,
    onChangeDelay,
    onSelectTrack,
    selectedTrackId,
    sticky,
    tracks,
  } = state;
  return (
    <>
      <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
        Track
      </Text>
      {tracks.map((track, index) => {
        const selected = selectedTrackId === track.id;
        const first = index === 0;
        const last = index === tracks.length - 1;
        return (
          <StickyActiveItem
            key={track.id}
            list={sticky}
            active={selected}
            style={{ marginTop: first ? 0 : -1 }}
          >
            <TouchableOpacity
              onPress={() => onSelectTrack(track.id)}
              activeOpacity={0.7}
              className={`flex-row items-center justify-between border border-border/50 px-4 py-3.5 ${
                first ? "rounded-t-md" : ""
              } ${last ? "rounded-b-md" : ""} ${
                selected ? "bg-accent" : "bg-muted/20"
              }`}
            >
              <View className="flex-1">
                <Text
                  className={`text-[15px] leading-[22px] font-medium ${selected ? "text-foreground font-semibold" : "text-foreground"}`}
                >
                  {track.label}
                </Text>
                {track.detail && (
                  <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                    {track.detail}
                  </Text>
                )}
              </View>
              {selected && <IconCheck />}
            </TouchableOpacity>
          </StickyActiveItem>
        );
      })}
      <View className="h-6" />

      <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
        Sync Delay
      </Text>
      <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md">
        <Button
          help={HELP.subtitleEarlier}
          accessibilityLabel="Show subtitles earlier"
          onPress={() => onChangeDelay(Math.round((delay - 0.25) * 100) / 100)}
          variant="outline"
          size="icon"
          className="size-12 border-border/50"
          disabled={!enabled}
        >
          <Minus size={20} color={FOREGROUND} />
        </Button>
        <View className="items-center">
          <Text className="text-2xl font-bold text-foreground">
            {formatDelay(delay)}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            Negative = earlier
          </Text>
        </View>
        <Button
          help={HELP.subtitleLater}
          accessibilityLabel="Show subtitles later"
          onPress={() => onChangeDelay(Math.round((delay + 0.25) * 100) / 100)}
          variant="outline"
          size="icon"
          className="size-12 border-border/50"
          disabled={!enabled}
        >
          <Plus size={20} color={FOREGROUND} />
        </Button>
      </View>

      <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 mt-6">
        Position
      </Text>
    </>
  );
};
