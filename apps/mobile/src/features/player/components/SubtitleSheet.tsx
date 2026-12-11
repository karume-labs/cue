import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Check, Minus, Plus } from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useId, useMemo } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { BACKGROUND, BORDER, FOREGROUND, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlayGate";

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
      statusText,
    },
    ref,
  ) => {
    const overlayId = useId();
    // A sheet that is open when its screen goes away must not leave a mark.
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    const snapPoints = useMemo(() => ["55%"], []);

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
        // The content panning gesture took every tap on a row before the row
        // saw it, so a track could not be picked. The handle still drags.
        enableContentPanningGesture={false}
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        <BottomSheetView style={{ flex: 1 }}>
          {/* A plain ScrollView, not the sheet's own: the sheet's scroll view
              took the taps before a row could see them. */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}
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
            <View className="mb-6 overflow-hidden rounded-xl border border-border/50">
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
            <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-xl">
              <Button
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
          </ScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

const IconCheck = () => (
  <View className="bg-primary rounded-full size-5 items-center justify-center">
    <Check size={13} color={BACKGROUND} strokeWidth={3} />
  </View>
);

SubtitleSheet.displayName = "SubtitleSheet";

export default SubtitleSheet;
