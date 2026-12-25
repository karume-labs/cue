import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
} from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useId, useMemo } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { HELP } from "@/features/help/catalog";
import { BACKGROUND, BORDER, FOREGROUND, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";

export interface SubtitleTrackOption {
  id: string;
  label: string;
  detail?: string;
}

interface SubtitleSheetProps {
  tracks: SubtitleTrackOption[];
  selectedTrackId: string;
  onSelectTrack: (id: string) => void;
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  delay: number;
  onChangeDelay: (delay: number) => void;
  /** Percent of the screen height, measured from the bottom edge. */
  position: number;
  onChangePosition: (position: number) => void;
  /** Auto-fetch state, e.g. "No subtitles found for this title" (E2). */
  statusText?: string | null;
}

const SubtitleSheet = forwardRef<BottomSheetModal, SubtitleSheetProps>(
  (
    {
      tracks,
      selectedTrackId,
      onSelectTrack,
      enabled,
      onToggleEnabled,
      delay,
      onChangeDelay,
      position,
      onChangePosition,
      statusText,
    },
    ref,
  ) => {
    const overlayId = useId();
    // The last block clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    // A sheet that is open when its screen goes away must not leave a mark.
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    // The player runs in landscape, where the sheet is short: this list
    // scrolls inside it, so the Sync Delay row is still reachable.
    const snapPoints = useMemo(() => ["78%"], []);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior="close"
        />
      ),
      [],
    );

    const formatDelay = (seconds: number) =>
      `${seconds > 0 ? "+" : ""}${seconds.toFixed(2)}s`;

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER /* --color-popover */ }}
        handleIndicatorStyle={{
          backgroundColor: BORDER /* --color-border */,
        }}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        {/* The sheet's own scroll view: a plain one grew past the sheet in
            landscape, so the Sync Delay controls below the list could not be
            reached. The rows keep their taps because the content panning
            gesture is off. */}
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: sheetBottom,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-2">
            Subtitles
          </Text>
          {statusText && (
            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-4">
              {statusText}
            </Text>
          )}
          {!statusText && <View className="mb-4" />}

          <View className="flex-row items-center justify-between mb-6">
            <Text className="text-foreground/80 text-[15px] leading-[22px]">
              Enabled
            </Text>
            <Switch
              checked={enabled}
              onCheckedChange={onToggleEnabled}
              accessibilityLabel="Toggle subtitles"
            />
          </View>

          <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Track
          </Text>
          <View className="mb-6 overflow-hidden rounded-md border border-border/50">
            {tracks.map((track, index) => {
              const selected = selectedTrackId === track.id;
              return (
                <TouchableOpacity
                  key={track.id}
                  onPress={() => onSelectTrack(track.id)}
                  activeOpacity={0.7}
                  className={`flex-row items-center justify-between px-4 py-3.5 ${index > 0 ? "border-t border-border/40" : ""} ${selected ? "bg-accent" : "bg-muted/20"}`}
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
              );
            })}
          </View>

          <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Sync Delay
          </Text>
          <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md">
            <Button
              help={HELP.subtitleEarlier}
              accessibilityLabel="Show subtitles earlier"
              onPress={() =>
                onChangeDelay(Math.round((delay - 0.25) * 100) / 100)
              }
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
              onPress={() =>
                onChangeDelay(Math.round((delay + 0.25) * 100) / 100)
              }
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
          <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md mb-2">
            <Button
              help={HELP.subtitleMoveDown}
              onPress={() => onChangePosition(position - 5)}
              variant="outline"
              size="icon"
              className="size-12 border-border/50"
              disabled={!enabled || position <= 2}
              accessibilityLabel="Move subtitles down"
            >
              <ChevronDown size={20} color={FOREGROUND} />
            </Button>
            <View className="items-center">
              <Text className="text-2xl font-bold text-foreground">
                {position}%
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                From the bottom
              </Text>
            </View>
            <Button
              help={HELP.subtitleMoveUp}
              onPress={() => onChangePosition(position + 5)}
              variant="outline"
              size="icon"
              className="size-12 border-border/50"
              disabled={!enabled || position >= 80}
              accessibilityLabel="Move subtitles up"
            >
              <ChevronUp size={20} color={FOREGROUND} />
            </Button>
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

const IconCheck = () => (
  <View className="bg-primary rounded-md size-5 items-center justify-center">
    <Check size={13} color={BACKGROUND} strokeWidth={3} />
  </View>
);

SubtitleSheet.displayName = "SubtitleSheet";

export default SubtitleSheet;
