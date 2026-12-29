import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Linking, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { KeyCheckButton } from "@/features/onboarding/components/KeyCheckButton";
import type { useTmdbKeySettingsState } from "@/features/settings/components/TmdbKeySettingsState";
import { TMDB_GUIDE_URL } from "@/lib/constants";

interface TmdbKeySettingsContentPart2Props {
  state: ReturnType<typeof useTmdbKeySettingsState>;
}

export const TmdbKeySettingsContentPart2 = ({
  state,
}: TmdbKeySettingsContentPart2Props) => {
  const {
    error,
    inputY,
    keyboardVisible,
    scrollRef,
    setError,
    setStatus,
    setValue,
    sheetBottom,
    sheetRef,
    status,
    submit,
    value,
  } = state;
  return (
    <View
      style={{
        flex: 1,
        paddingBottom: keyboardVisible ? 8 : sheetBottom,
      }}
    >
      <BottomSheetScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-[22px] leading-[28px] font-bold text-foreground">
          TMDB API Key
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground mt-1">
          The key is checked with one request before Cue saves it. The old key
          keeps working until the new one passes.
        </Text>
        <TouchableOpacity
          onPress={() => Linking.openURL(TMDB_GUIDE_URL)}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="Read the guide: how to get a TMDB key"
          className="self-start min-h-9 justify-center mb-4"
        >
          <Text className="text-[15px] leading-[22px] font-semibold text-primary">
            How to get a TMDB key
          </Text>
        </TouchableOpacity>

        <Input
          value={value}
          onLayout={(event) => {
            inputY.current = event.nativeEvent.layout.y;
          }}
          onChangeText={(text) => {
            setValue(text);
            setError(null);
            setStatus("idle");
          }}
          placeholder="New TMDB API key"
          autoCapitalize="none"
          autoCorrect={false}
          editable={status !== "checking"}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (value.trim() && status !== "checking") void submit();
          }}
        />

        {error && (
          // Soft red, the same weight as the rejected button.
          <Text className="text-[15px] leading-[22px] text-destructive/80 mt-3">
            {error}
          </Text>
        )}
      </BottomSheetScrollView>
      <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
        <Button
          variant="outline"
          className="flex-1 min-h-12"
          onPress={() => sheetRef.current?.dismiss()}
        >
          <Text>Cancel</Text>
        </Button>
        <View className="flex-[1.5]">
          <KeyCheckButton
            status={status}
            idleLabel="Check and save"
            onPress={submit}
            disabled={!value.trim()}
            variant="default"
            className="w-full"
          />
        </View>
      </View>
    </View>
  );
};
