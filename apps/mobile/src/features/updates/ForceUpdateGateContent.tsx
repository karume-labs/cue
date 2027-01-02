import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { ForceUpdateGateContentPart2 } from "@/features/updates/ForceUpdateGateContentPart2";
import type { useForceUpdateGateState } from "@/features/updates/ForceUpdateGateState";
import { skipLaunchUpdate } from "@/features/updates/service";
import { openInstallAppsPage } from "@/lib/system-settings";

interface ForceUpdateGateContentProps {
  state: ReturnType<typeof useForceUpdateGateState>;
}

export const ForceUpdateGateContent = ({
  state,
}: ForceUpdateGateContentProps) => {
  const {
    colors,
    permissionNeeded,
    primary,
    renderAction,
    secondary,
    show,
    skippable,
  } = state;
  return (
    <Modal
      visible={show}
      // No fade: the home screen behind must never show for a frame before the
      // gate covers it.
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (skippable) skipLaunchUpdate();
      }}
    >
      <SafeAreaView
        edges={["top", "bottom"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          <ForceUpdateGateContentPart2 state={state} />

          {permissionNeeded ? (
            <View className="rounded-md border border-border/60 bg-muted/50 p-3 mb-4">
              <Text className="text-[14px] leading-[20px] text-foreground">
                App installs are off. Turn them on in Settings or in onboarding,
                then tap Install update again.
              </Text>
              <TouchableOpacity
                onPress={openInstallAppsPage}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Open settings to allow app installs"
                className="mt-3 min-h-10 items-center justify-center rounded-md bg-primary px-4"
              >
                <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
                  Open Settings
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>

        {/* Pinned action bar: main action on the right and bigger. */}
        {(secondary || primary) && (
          <View className="flex-row gap-3 border-t border-border/40 px-6 pb-4 pt-3">
            {secondary ? renderAction(secondary) : null}
            {primary ? renderAction(primary) : null}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};
