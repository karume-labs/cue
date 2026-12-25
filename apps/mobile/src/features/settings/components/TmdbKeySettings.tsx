import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { KeyRound } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Linking, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  KeyCheckButton,
  type KeyCheckStatus,
} from "@/features/onboarding/components/KeyCheckButton";
import { checkTmdbKey } from "@/features/onboarding/components/TmdbKeySlide";
import { TMDB_GUIDE_URL } from "@/lib/constants";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
import { loadTmdbKey, saveTmdbKey } from "@/services/TmdbKeyStore";
import { preloadCues } from "@/services/tmdb/cuePreload";

// Settings row for the TMDB key. The row only shows the state; the new key is
// typed in a bottom sheet, and it is saved after one real TMDB request
// accepts it.
const TmdbKeySettings: React.FC = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  // The Cancel row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const snapPoints = useMemo(() => ["65%"], []);

  const [hasKey, setHasKey] = useState(false);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<KeyCheckStatus>("idle");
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
    setStatus("checking");
    setError(null);
    setSaved(false);
    const result = await checkTmdbKey(value);
    if (!result.ok) {
      setStatus("rejected");
      setError(result.message);
      return;
    }
    setStatus("accepted");
    await saveTmdbKey(value.trim());
    // J6: a valid key is the trigger to fill the curated cache.
    void preloadCues("key saved");
    setHasKey(true);
    setSaved(true);
    setValue("");
    // A short pause so the accepted button is seen before the sheet closes.
    setTimeout(() => sheetRef.current?.dismiss(), 700);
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
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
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
          setStatus("idle");
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: sheetBottom,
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

          <KeyCheckButton
            status={status}
            idleLabel="Check and save"
            onPress={submit}
            disabled={!value.trim()}
            variant="default"
            className="mt-6"
          />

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
