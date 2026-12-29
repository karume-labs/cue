import { X } from "lucide-react-native";
import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useHelpProviderState } from "@/features/help/use-help-provider-state";
import { useModalBack } from "@/lib/use-modal-back";

interface HelpProviderContentPart2Props {
  state: ReturnType<typeof useHelpProviderState>;
}

export const HelpProviderContentPart2 = ({
  state,
}: HelpProviderContentPart2Props) => {
  const { closeDialog, dialog, dialogScrollMax, height, insets } = state;
  useModalBack(dialog !== null, closeDialog);
  return (
    <Modal
      visible={dialog !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeDialog}
    >
      <View
        className="flex-1 items-center justify-center bg-black/60 px-5"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View
          accessibilityViewIsModal
          className="w-full max-w-[520px] overflow-hidden rounded-md border border-border bg-card"
          style={{
            maxHeight: Math.max(200, height - insets.top - insets.bottom - 32),
          }}
        >
          <View className="flex-row items-center gap-3 border-b border-border/60 px-5 py-4">
            <Text
              accessibilityLiveRegion="polite"
              className="flex-1 text-foreground font-bold text-[18px] leading-[24px]"
            >
              {dialog?.label ?? ""}
            </Text>
            <TouchableOpacity
              onPress={closeDialog}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Close help"
              focusable
              className="size-9 items-center justify-center rounded-md border border-border/60 bg-muted"
            >
              <Icon as={X} size={16} className="text-foreground" />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={{ maxHeight: dialogScrollMax }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingVertical: 16,
            }}
            showsVerticalScrollIndicator
          >
            <Text className="text-muted-foreground text-[15px] leading-[22px]">
              {dialog?.description ?? ""}
            </Text>
            <Text className="mt-4 text-muted-foreground/70 text-[13px] leading-[18px]">
              Long press any icon button to see its label. Tap the label to open
              this help.
            </Text>
          </ScrollView>
          <View className="border-t border-border/60 px-5 py-4">
            <Button onPress={closeDialog}>
              <Text>Understood</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};
