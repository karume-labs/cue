import { router } from "expo-router";
import {
  ArrowUpRight,
  ChevronLeft,
  RotateCcw,
  Sparkles,
} from "lucide-react-native";
import {
  Image,
  Linking,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
} from "react-native";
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
import { useAppStore } from "@/features/shared/store/useAppStore";
import { PORTFOLIO_URL } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

const KARUME_LOGO = require("@/../assets/credits/karume.png");
const LIGHT_TILE = "#EDE9FE";

// Settings > Karume Labs, opened from the Made by card on About. It holds the
// Karume Labs about, the one permanent list of my other projects, and the
// controls for the quiet credit cards shown at rest moments.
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
  // The studio card is this page itself, so it is not one of the other
  // projects in the list.
  const projects = list.items.filter((item) => item.category !== "studio");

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
            Karume Labs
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
          paddingTop: 12,
          // No tab bar on this page, so the same bottom room its sibling
          // pages use is enough.
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mb-8">
          <View
            className="size-24 rounded-3xl overflow-hidden items-center justify-center mb-4"
            style={{ backgroundColor: LIGHT_TILE }}
          >
            <Image
              source={KARUME_LOGO}
              className="w-full h-full"
              resizeMode="contain"
            />
          </View>
          <Text className="text-2xl font-bold text-foreground">
            Karume Labs
          </Text>
          <Text className="text-[15px] leading-[22px] text-muted-foreground mt-1 text-center">
            I just never thought I couldn't
          </Text>
          <TouchableOpacity
            onPress={() => Linking.openURL(PORTFOLIO_URL)}
            activeOpacity={0.7}
            accessibilityRole="link"
            accessibilityLabel="karume.one"
            className="mt-4 min-h-9 flex-row items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-4"
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-primary">
              karume.one
            </Text>
            <Icon as={ArrowUpRight} size={14} className="text-primary" />
          </TouchableOpacity>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          About
        </Text>
        <View className="bg-card border border-border/50 rounded-xl p-5 mb-8">
          <Text className="text-[15px] leading-[22px] text-muted-foreground">
            Karume Labs is my small studio for useful apps. Cue is one of them,
            and the projects below are the others. Each one is built with care
            for a small, real problem.
          </Text>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          My other projects
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden mb-8">
          {projects.map((project, index) => (
            <View
              key={project.id}
              className={index > 0 ? "border-t border-border/10" : ""}
            >
              <CreditLine item={project} inList />
            </View>
          ))}
          {projects.length === 0 && (
            <Text className="p-5 text-[13px] leading-[18px] text-muted-foreground">
              No projects to show.
            </Text>
          )}
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Credits at rest
        </Text>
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
                  One quiet card at rest moments. Off stops the check for new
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

        <Text className="text-[13px] leading-[18px] text-muted-foreground/70 mt-4">
          Credits never appear while you are watching, scrolling or typing, and
          they never push the screen around. They are links to my own projects.
          No tracking, and the only requests are for the list and its icons.
        </Text>
      </ScrollView>
    </View>
  );
};

export default AttributionsScreen;
