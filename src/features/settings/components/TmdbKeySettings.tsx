import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { KeyRound } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { checkTmdbKey } from "@/features/onboarding/components/TmdbKeySlide";
import { useThemeColors } from "@/lib/useThemeColors";
import { loadTmdbKey, saveTmdbKey } from "@/services/TmdbKeyStore";
import { preloadCues } from "@/services/tmdb/cuePreload";

// Settings row for the TMDB key. The row only shows the state; the new key is
// typed in a bottom sheet, and it is saved after one real TMDB request
// accepts it.
const TmdbKeySettings: React.FC = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const snapPoints = useMemo(() => ["55%"], []);

  const [hasKey, setHasKey] = useState(false);
  const [value, setValue] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadTmdbKey().then((key) => setHasKey(!!key));
  }, []);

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
    setValue("");
    setError(null);
    sheetRef.current?.present();
  };

  const submit = async () => {
    setChecking(true);
    setError(null);
    setSaved(false);
    const result = await checkTmdbKey(value);
    setChecking(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await saveTmdbKey(value.trim());
    // J6: a valid key is the trigger to fill the curated cache.
    void preloadCues("key saved");
    setHasKey(true);
    setSaved(true);
    setValue("");
    sheetRef.current?.dismiss();
  };

  return (
    <View className="p-5">
      <TouchableOpacity
        onPress={openSheet}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Change the TMDB API key"
        className="flex-row items-center justify-between"
      >
        <View className="flex-row items-center gap-4">
          <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
            <Icon as={KeyRound} className="text-primary" size={20} />
          </View>
          <View>
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              TMDB API Key
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {hasKey ? "Key saved on this device" : "No key saved"}
              {saved ? " · Key updated" : ""}
            </Text>
          </View>
        </View>
        <Text className="text-[15px] leading-[22px] font-semibold text-primary">
          Change
        </Text>
      </TouchableOpacity>

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        keyboardBehavior="interactive"
        enablePanDownToClose
        onDismiss={() => {
          setValue("");
          setError(null);
          // A check that was still running when the sheet closed must not
          // leave the next open on "Checking key…".
          setChecking(false);
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 32,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            TMDB API Key
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground mt-1 mb-6">
            The key is checked with one request before Cue saves it. The old key
            keeps working until the new one passes.
          </Text>

          <Input
            value={value}
            onChangeText={(text) => {
              setValue(text);
              setError(null);
            }}
            placeholder="New TMDB API key"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!checking}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (value.trim() && !checking) void submit();
            }}
          />

          {error && (
            <Text className="text-[15px] leading-[22px] text-destructive mt-3">
              {error}
            </Text>
          )}

          {checking ? (
            <View className="flex-row items-center justify-center gap-2 mt-6">
              <ActivityIndicator color={colors.primary} />
              <Text className="text-[15px] leading-[22px] text-muted-foreground">
                Checking key…
              </Text>
            </View>
          ) : (
            <Button
              onPress={submit}
              disabled={!value.trim()}
              className="mt-6 w-full"
            >
              <Text className="font-semibold">Check and save</Text>
            </Button>
          )}

          <TouchableOpacity
            onPress={() => sheetRef.current?.dismiss()}
            activeOpacity={0.7}
            className="h-12 items-center justify-center mt-2"
          >
            <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground">
              Cancel
            </Text>
          </TouchableOpacity>
        </BottomSheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

export default TmdbKeySettings;
