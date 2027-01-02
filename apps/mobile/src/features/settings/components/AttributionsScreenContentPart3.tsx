import { ArrowUpRight, RotateCcw } from "lucide-react-native";
import { Image, Linking, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { AttributionsScreenContentPart2 } from "@/features/settings/components/AttributionsScreenContentPart2";
import type { useAttributionsScreenState } from "@/features/settings/components/use-attributions-screen-state";
import { ATTRIBUTION_URL, PORTFOLIO_URL } from "@/lib/constants";

interface AttributionsScreenContentPart3Props {
  state: ReturnType<typeof useAttributionsScreenState>;
}

export const AttributionsScreenContentPart3 = ({
  state,
}: AttributionsScreenContentPart3Props) => {
  const { debugResetCaps, projects } = state;
  return (
    <>
      <View className="items-center mb-8">
        <Image
          source={require("~/assets/credits/karume.png")}
          style={{ width: 96, height: 96 }}
          resizeMode="contain"
        />
        <Text className="text-2xl font-bold text-foreground">Karume Labs</Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground mt-1 text-center">
          I just never thought I couldn't
        </Text>
        <TouchableOpacity
          onPress={() => Linking.openURL(PORTFOLIO_URL)}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="karume.one"
          className="mt-4 min-h-9 flex-row items-center gap-1.5 rounded-md border border-primary/25 bg-primary/10 px-4"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-primary">
            karume.one
          </Text>
          <Icon as={ArrowUpRight} size={14} className="text-primary" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => Linking.openURL(ATTRIBUTION_URL)}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="Attribution"
          className="mt-2 min-h-9 flex-row items-center gap-1.5 rounded-md border border-primary/25 bg-primary/10 px-4"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-primary">
            Attribution
          </Text>
          <Icon as={ArrowUpRight} size={14} className="text-primary" />
        </TouchableOpacity>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        About
      </Text>
      <View className="bg-card border border-border/50 rounded-md p-5 mb-8">
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          Karume Labs is my small studio for useful apps. Cue is one of them,
          and the projects below are the others. Each one is built with care for
          a small, real problem.
        </Text>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        My other projects
      </Text>
      <View className="bg-card border border-border/50 rounded-md overflow-hidden mb-8">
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
      <View className="bg-card border border-border/50 rounded-md overflow-hidden">
        <AttributionsScreenContentPart2 state={state} />

        {__DEV__ && (
          <TouchableOpacity
            onPress={() => {
              debugResetCaps();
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
    </>
  );
};
