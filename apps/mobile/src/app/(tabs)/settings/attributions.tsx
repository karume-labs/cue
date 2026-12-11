import { router } from "expo-router";
import { ChevronLeft, RotateCcw, Sparkles } from "lucide-react-native";
import { ScrollView, StatusBar, TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { refreshCredits } from "@/features/credits/creditSource";
import { useCreditsStore } from "@/features/credits/creditsStore";
import { useCredit } from "@/features/credits/gate";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { tabBarSpace } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

// Settings > Attributions. The user is here on purpose, so a credit is allowed
// on this page too (surface "settings").
const AttributionsScreen = () => {
  const insets = useSafeAreaInsets();
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const list = useCreditsStore((state) => state.list);
  const setList = useCreditsStore((state) => state.setList);
  const dismissed = useCreditsStore((state) => state.dismissed);
  const resetDismissals = useCreditsStore((state) => state.resetDismissals);
  const debugResetCaps = useCreditsStore((state) => state.debugResetCaps);
  const enabled = settings.creditsEnabled ?? true;
  const credit = useCredit("settings", true);

  const dismissedCount = Object.values(dismissed).filter(
    (until) => until > Date.now(),
  ).length;

  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="size-10 bg-muted/60 items-center justify-center rounded-xl border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </TouchableOpacity>
          <Text variant="title" className="text-foreground">
            Attributions
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingBottom: tabBarSpace(insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden">
          <View className="flex-row items-center justify-between p-5">
            <View className="flex-row items-center gap-4 flex-1">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Sparkles} className="text-primary" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Show credits for my other projects
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  One quiet line at rest moments. Off stops the check for new
                  ones.
                </Text>
              </View>
            </View>
            <Switch
              checked={enabled}
              onCheckedChange={(value) =>
                updateSettings({ creditsEnabled: value })
              }
              accessibilityLabel="Show credits for my other projects"
            />
          </View>

          <TouchableOpacity
            onPress={resetDismissals}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-t border-border/10"
          >
            <View className="flex-1">
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                Reset dismissed items
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {dismissedCount === 0
                  ? "Nothing is dismissed"
                  : `${dismissedCount} hidden for 30 days. Tap to show them again.`}
              </Text>
            </View>
            <Icon
              as={RotateCcw}
              size={18}
              className="text-muted-foreground/60"
            />
          </TouchableOpacity>

          {__DEV__ && (
            <TouchableOpacity
              onPress={async () => {
                const result = await refreshCredits({ force: true });
                setList(result.list);
                console.info(
                  `[credits] debug refresh ${result.source} items=${result.list.items.length}`,
                );
              }}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-5 border-t border-border/10"
            >
              <View className="flex-1">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Refresh now (debug)
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Ignores the 12 hour wait. Debug builds only.
                </Text>
              </View>
              <Icon
                as={RotateCcw}
                size={18}
                className="text-muted-foreground/60"
              />
            </TouchableOpacity>
          )}

          {__DEV__ && (
            <TouchableOpacity
              onPress={() => {
                debugResetCaps();
                console.info("[credits] debug caps reset");
              }}
              activeOpacity={0.7}
              className="flex-row items-center justify-between p-5 border-t border-border/10"
            >
              <View className="flex-1">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Allow a show now (debug)
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Turns off the first-day and daily caps. Debug builds only.
                </Text>
              </View>
              <Icon
                as={RotateCcw}
                size={18}
                className="text-muted-foreground/60"
              />
            </TouchableOpacity>
          )}
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mt-8 mb-3 uppercase tracking-wider">
          My other projects
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden">
          {list.items.map((item, index) => (
            <View
              key={item.id}
              className={index > 0 ? "border-t border-border/10" : ""}
            >
              <CreditLine item={item} className="p-5" />
            </View>
          ))}
          {list.items.length === 0 && (
            <Text className="p-5 text-[13px] leading-[18px] text-muted-foreground">
              No credits to show.
            </Text>
          )}
        </View>

        <Text className="text-[13px] leading-[18px] text-muted-foreground/70 mt-4">
          Credits never appear while you are watching, scrolling or typing, and
          they never push the screen around. They are links to my own projects.
          No tracking, and the only requests are for the list and its icons.
        </Text>

        {credit.item && (
          <View className="mt-6">
            <CreditLine
              item={credit.item}
              onDismiss={credit.dismiss}
              className="py-1"
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default AttributionsScreen;
