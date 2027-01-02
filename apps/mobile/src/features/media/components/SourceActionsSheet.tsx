import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Download, Film, Info, Layers, Play } from "lucide-react-native";
import { useCallback } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetActionGroup } from "@/components/ui/SheetActionGroup";
import { SheetActionHeader } from "@/components/ui/SheetActionHeader";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { SheetPrimaryAction } from "@/components/ui/SheetPrimaryAction";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";
import type { MovieTorrent } from "@/types/movie";

interface SourceActionsSheetProps {
  open: boolean;
  torrent: MovieTorrent | null;
  mode: "stream" | "download";
  isTv: boolean;
  onClose: () => void;
  onSelect: (torrent: MovieTorrent, mode: "stream" | "download") => void;
  onOpenSeason?: (torrent: MovieTorrent) => void;
  onInspect: (torrent: MovieTorrent) => void;
}

export const SourceActionsSheet = ({
  open,
  torrent,
  mode,
  isTv,
  onClose,
  onSelect,
  onOpenSeason,
  onInspect,
}: SourceActionsSheetProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  useOverlayRegistration(open);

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

  const pack =
    isTv && (torrent?.kind === "season" || torrent?.kind === "series");
  const streamPack = mode === "stream" && pack;
  const primaryLabel =
    mode === "download" ? "Download" : streamPack ? "Episodes" : "Play";
  const primaryIcon =
    mode === "download" ? Download : streamPack ? Layers : Play;

  const runPrimary = () => {
    if (!torrent) return;
    if (streamPack && onOpenSeason) onOpenSeason(torrent);
    else onSelect(torrent, mode);
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      enablePanDownToClose
      onDismiss={() => {
        handleDismiss();
        onClose();
      }}
    >
      {torrent ? (
        <BottomSheetView
          style={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: sheetBottom + 20,
          }}
        >
          <SheetActionHeader
            title={torrent.label ?? torrent.quality}
            meta={[torrent.quality, torrent.size, `${torrent.seeds ?? 0} seeds`]
              .filter(Boolean)
              .join(" • ")}
            icon={Film}
          />
          <View className="mt-4 gap-2.5">
            <SheetPrimaryAction
              label={primaryLabel}
              icon={primaryIcon}
              onPress={runPrimary}
              accessibilityLabel={primaryLabel}
            />
            <SheetActionGroup
              actions={[
                {
                  key: "inspect",
                  label: "Inspect",
                  icon: Info,
                  onPress: () => onInspect(torrent),
                  showChevron: true,
                },
              ]}
            />
            <SheetCloseButton onPress={onClose} />
          </View>
        </BottomSheetView>
      ) : null}
    </BottomSheetModal>
  );
};
