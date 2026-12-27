import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  type BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { KeyRound } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Linking, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  KeyCheckButton,
  type KeyCheckStatus,
} from "@/features/onboarding/components/KeyCheckButton";
import { checkTmdbKey } from "@/features/onboarding/components/TmdbKeySlide";
import SettingsRow from "@/features/settings/components/SettingsRow";
import { TMDB_GUIDE_URL } from "@/lib/constants";
import { useKeyboardVisible } from "@/lib/hooks/useKeyboardVisible";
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
  const keyboardVisible = useKeyboardVisible();
  const snapPoints = useMemo(() => ["65%"], []);
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const inputY = useRef(0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<KeyCheckStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadTmdbKey().then((key) => setHasKey(!!key));
  }, []);

  // Once the keyboard has taken its space, bring the key field into view.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, inputY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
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
    setSheetOpen(true);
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
    <View>
      <SettingsRow
        icon={KeyRound}
        title="TMDB API Key"
        subtitle={`${hasKey ? "Key saved on this device" : "No key saved"}${saved ? " · Key updated" : ""}`}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel="Change the TMDB API key"
      />

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        keyboardBehavior="interactive"
        android_keyboardInputMode="adjustResize"
        enablePanDownToClose
        onChange={(index) => setSheetOpen(index >= 0)}
        onDismiss={() => {
          setSheetOpen(false);
          setValue("");
          setError(null);
          // A check that was still running when the sheet closed must not
          // leave the next open on "Checking key…".
          setStatus("idle");
        }}
      >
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
              The key is checked with one request before Cue saves it. The old
              key keeps working until the new one passes.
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
      </BottomSheetModal>
    </View>
  );
};

export default TmdbKeySettings;
