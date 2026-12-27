import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Check, type LucideIcon } from "lucide-react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import SettingsRow from "@/features/settings/components/SettingsRow";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface ChoiceSettingProps<T extends string> {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  saveLabel?: string;
  bordered?: boolean;
}

/**
 * A settings card row that shows the current choice first, with a bottom
 * sheet for the options. The choice is saved with the primary button.
 */
const ChoiceSetting = <T extends string>({
  icon,
  title,
  subtitle,
  description,
  value,
  options,
  onChange,
  accessibilityLabel,
  saveLabel = "Save",
  bordered = false,
}: ChoiceSettingProps<T>) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<T>(value);
  const snapPoints = useMemo(
    () => [options.length > 2 ? "65%" : "50%"],
    [options.length],
  );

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

  const openSheet = () => {
    setDraft(value);
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const save = () => {
    sheetRef.current?.dismiss();
    if (draft !== value) onChange(draft);
  };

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
        onChange={(index) => setSheetOpen(index >= 0)}
        onDismiss={() => setSheetOpen(false)}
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
              {title}
            </Text>
            <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
              {description}
            </Text>

            <View className="mt-5 gap-2">
              {options.map((option) => {
                const selected = draft === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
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
                );
              })}
            </View>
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

export default ChoiceSetting;
