import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Plus } from "lucide-react-native";
import type { RefObject } from "react";
import { useCallback } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { SourceRow } from "@/features/settings/components/SourceRow";
import { BORDER, POPOVER } from "@/lib/colors";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import type { MediaSource } from "@/stores/sources-store";

interface SourcesListSheetProps {
  sources: MediaSource[];
  busy: string | null;
  listOpen: boolean;
  sheetRef: RefObject<BottomSheetModal | null>;
  onOpenChange: (open: boolean) => void;
  onDismiss: () => void;
  onAdd: () => void;
  onCheck: (id: string) => void;
  onEdit: (id: string) => void;
  onRemove: (source: MediaSource) => void;
  onPlay: (uri: string, name: string) => void;
  onBrowse: (id: string) => void;
}

export const SourcesListSheet: React.FC<SourcesListSheetProps> = ({
  sources,
  busy,
  sheetRef,
  onOpenChange,
  onDismiss,
  onAdd,
  onCheck,
  onEdit,
  onRemove,
  onPlay,
  onBrowse,
}) => {
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("65%");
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

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER }}
      handleIndicatorStyle={{ backgroundColor: BORDER }}
      enablePanDownToClose
      onChange={(index) => onOpenChange(index >= 0)}
      onDismiss={onDismiss}
    >
      <View style={{ flex: 1, paddingBottom: sheetBottom }}>
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Own files and servers
          </Text>
          <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
            Optional. Cue works without this. Add a video file on this phone or
            the address of your own media server.
          </Text>

          <View className="mt-5 gap-3">
            {sources.length === 0 && (
              <View className="rounded-md border border-border/60 bg-muted/20 p-4">
                <Text className="text-center text-[13px] leading-[18px] text-muted-foreground">
                  No extra files or servers added.
                </Text>
              </View>
            )}

            {sources.map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                busy={busy === source.id}
                onCheck={() => onCheck(source.id)}
                onEdit={() => onEdit(source.id)}
                onRemove={() => onRemove(source)}
                onPlay={() => onPlay(source.uri, source.name)}
                onBrowse={() => onBrowse(source.id)}
              />
            ))}
          </View>
        </BottomSheetScrollView>
        <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
          <SheetCloseButton
            className="flex-1"
            onPress={() => sheetRef.current?.dismiss()}
          />
          <Button className="flex-[1.5] min-h-12 rounded-md" onPress={onAdd}>
            <Text>Add a file or server</Text>
            <Icon as={Plus} size={16} className="text-primary-foreground" />
          </Button>
        </View>
      </View>
    </BottomSheetModal>
  );
};
