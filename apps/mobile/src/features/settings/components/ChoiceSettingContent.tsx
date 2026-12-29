import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Check } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import type { useChoiceSettingState } from "@/features/settings/components/ChoiceSettingState";
import { SettingsRow } from "@/features/settings/components/SettingsRow";

interface ChoiceSettingContentProps<T extends string> {
  state: ReturnType<typeof useChoiceSettingState<T>>;
}

export const ChoiceSettingContent = <T extends string>({
  state,
}: ChoiceSettingContentProps<T>) => {
  const {
    accessibilityLabel,
    bordered,
    colors,
    description,
    draft,
    icon,
    openSheet,
    options,
    renderBackdrop,
    save,
    saveLabel,
    setDraft,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    sticky,
    subtitle,
    title,
  } = state;
  return (
    <>
      <SettingsRow
        icon={icon}
        title={title}
        subtitle={subtitle}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel={accessibilityLabel ?? title}
        bordered={bordered}
      />

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onChange={(index) => {
          setSheetOpen(index >= 0);
          if (index >= 0) sticky.reset();
        }}
        onDismiss={() => setSheetOpen(false)}
      >
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            {...sticky.scrollProps}
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <Text className="text-[22px] leading-[28px] font-bold text-foreground">
              {title}
            </Text>
            <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
              {description}
            </Text>

            {options.map((option, index) => {
              const selected = draft === option.value;
              return (
                <StickyActiveItem
                  key={option.value}
                  list={sticky}
                  active={selected}
                  style={{ marginTop: index === 0 ? 20 : 8 }}
                >
                  <TouchableOpacity
                    onPress={() => setDraft(option.value)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={option.label}
                    className={`rounded-md border p-4 flex-row items-center gap-3 ${
                      selected
                        ? "border-primary bg-primary/10"
                        : "border-border/60 bg-card"
                    }`}
                  >
                    <View className="flex-1">
                      <Text
                        className={`text-[15px] leading-[22px] font-semibold ${
                          selected ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {option.label}
                      </Text>
                      {option.hint ? (
                        <Text className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">
                          {option.hint}
                        </Text>
                      ) : null}
                    </View>
                    {selected ? (
                      <Icon as={Check} size={18} className="text-primary" />
                    ) : null}
                  </TouchableOpacity>
                </StickyActiveItem>
              );
            })}
          </BottomSheetScrollView>

          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => sheetRef.current?.dismiss()}
            >
              <Text>Cancel</Text>
            </Button>
            <Button className="flex-[1.5]" onPress={save}>
              <Text>{saveLabel}</Text>
            </Button>
          </View>
        </View>
      </BottomSheetModal>
    </>
  );
};
