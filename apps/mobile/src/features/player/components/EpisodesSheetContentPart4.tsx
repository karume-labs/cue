import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { QuickScrollBar } from "@/components/ui/QuickScrollBar";
import {
  dismissSheet,
  SheetCloseButton,
} from "@/components/ui/SheetCloseButton";
import { EpisodesSheetContentPart3 } from "@/features/player/components/EpisodesSheetContentPart3";
import type { useEpisodesSheetState } from "@/features/player/components/EpisodesSheetState";
import { BORDER, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface EpisodesSheetContentPart4Props {
  state: ReturnType<typeof useEpisodesSheetState>;
}

export const EpisodesSheetContentPart4 = ({
  state,
}: EpisodesSheetContentPart4Props) => {
  const {
    insets,
    overlayId,
    railTop,
    ref,
    renderBackdrop,
    rows,
    scrubber,
    scrubbing,
    setScrubbing,
    sheetBottom,
    snapPoints,
  } = state;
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
      enableContentPanningGesture={false}
      enableHandlePanningGesture={!scrubbing}
      onChange={(index) => {
        if (index < 0) setScrubbing(false);
        setOverlayOpen(overlayId, index >= 0);
      }}
    >
      {/* The sheet's own scroll view: a plain one grew past the sheet in
            landscape, so the lower episode rows could not be reached. */}
      <EpisodesSheetContentPart3 state={state} />
      <View
        style={{ paddingBottom: sheetBottom }}
        className="border-t border-border/40 px-6 pt-3"
      >
        <SheetCloseButton onPress={() => dismissSheet(ref)} />
      </View>
      <QuickScrollBar
        count={rows.length}
        labelForIndex={scrubber.labelAt}
        onScrub={(index, phase) => {
          setScrubbing(phase !== "end");
          scrubber.jumpTo(index, phase === "end");
        }}
        topInset={Math.max(0, railTop ?? 0)}
        bottomInset={sheetBottom + 72}
        rightOffset={insets.right}
      />
    </BottomSheetModal>
  );
};
