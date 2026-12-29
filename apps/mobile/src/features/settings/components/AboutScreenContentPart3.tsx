import { Globe } from "lucide-react-native";
import { Linking, TouchableOpacity, View } from "react-native";
import { GithubIcon } from "@/components/ui/GithubIcon";
import { Icon } from "@/components/ui/Icon";
import { LinkedinIcon } from "@/components/ui/LinkedinIcon";
import { Text } from "@/components/ui/Text";
import { TwitterIcon } from "@/components/ui/TwitterIcon";
import type { useAboutScreenState } from "@/features/settings/components/use-about-screen-state";
import {
  GITHUB_URL,
  LINKEDIN_URL,
  PORTFOLIO_URL,
  TWITTER_URL,
} from "@/lib/constants";

interface AboutScreenContentPart3Props {
  state: ReturnType<typeof useAboutScreenState>;
}

export const AboutScreenContentPart3 = ({
  state,
}: AboutScreenContentPart3Props) => {
  const { colors } = state;
  return (
    <>
      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        Links
      </Text>
      <View className="bg-card border border-border/50 rounded-md overflow-hidden">
        <TouchableOpacity
          onPress={() => Linking.openURL(PORTFOLIO_URL)}
          activeOpacity={0.7}
          className="flex-row items-center justify-between p-5 border-b border-border/10"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              Portfolio
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              karume.one
            </Text>
          </View>
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
            <Icon as={Globe} className="text-primary" size={20} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => Linking.openURL(GITHUB_URL)}
          activeOpacity={0.7}
          className="flex-row items-center justify-between p-5 border-b border-border/10"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              GitHub
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              @karume-labs
            </Text>
          </View>
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
            <GithubIcon color={colors.primary} size={20} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => Linking.openURL(LINKEDIN_URL)}
          activeOpacity={0.7}
          className="flex-row items-center justify-between p-5 border-b border-border/10"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              LinkedIn
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              Daniel Karume
            </Text>
          </View>
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
            <LinkedinIcon color={colors.primary} size={20} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => Linking.openURL(TWITTER_URL)}
          activeOpacity={0.7}
          className="flex-row items-center justify-between p-5"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              Twitter
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              @karume_lab
            </Text>
          </View>
          <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
            <TwitterIcon color={colors.primary} size={20} />
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};
