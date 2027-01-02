import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Info } from "lucide-react-native";
import { useCallback, useMemo } from "react";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetActionHeader } from "@/components/ui/SheetActionHeader";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { SourceInspectSheetComments } from "@/features/media/components/SourceInspectSheetComments";
import { SourceInspectSheetFacts } from "@/features/media/components/SourceInspectSheetFacts";
import { SourceInspectSheetFiles } from "@/features/media/components/SourceInspectSheetFiles";
import { useSourceInspect } from "@/features/media/hooks/use-source-inspect";
import { evaluateSourceHealth } from "@/features/media/services/pick-source/source-health";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";
import { initialSourceDetails } from "@/services/torrents/source-details";
import type { MovieTorrent } from "@/types/movie";

interface SourceInspectSheetProps {
  open: boolean;
  torrent: MovieTorrent | null;
  title: string;
  onClose: () => void;
}

export const SourceInspectSheet = ({
  open,
  torrent,
  title,
  onClose,
}: SourceInspectSheetProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  useOverlayRegistration(open);
  const inspected = useSourceInspect(open, torrent, title);
  const details = useMemo(
    () => inspected.details ?? (torrent ? initialSourceDetails(torrent) : null),
    [inspected.details, torrent],
  );
  const health = useMemo(
    () => (torrent ? evaluateSourceHealth(torrent) : null),
    [torrent],
  );
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="none"
      />
    ),
    [],
  );
  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      snapPoints={["80%", "95%"]}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      enablePanDownToClose
      onDismiss={() => {
        handleDismiss();
        onClose();
      }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 4,
          paddingBottom: sheetBottom + 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {torrent && health && details ? (
          <>
            <SheetActionHeader
              title={torrent.label ?? torrent.quality}
              meta={[
                torrent.quality,
                torrent.size,
                `${torrent.seeds ?? 0} seeds`,
              ]
                .filter(Boolean)
                .join(" • ")}
              icon={Info}
            />
            <SourceInspectSheetFacts
              torrent={torrent}
              health={health}
              details={details}
              files={inspected.files}
              loadingDetails={inspected.loadingDetails}
            />
            <SourceInspectSheetFiles files={inspected.files} />
            <SourceInspectSheetComments
              details={details}
              loading={inspected.loadingDetails}
            />
            <SheetCloseButton className="mt-4" onPress={onClose} />
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};
