import { BookOpen, ChevronRight, Star } from "lucide-react-native";
import { Image, Linking, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import type { useAboutScreenState } from "@/features/settings/components/use-about-screen-state";
import { STAR_GUIDE_URL } from "@/lib/constants";

interface AboutScreenContentPart2Props {
  state: ReturnType<typeof useAboutScreenState>;
}

export const AboutScreenContentPart2 = ({
  state,
}: AboutScreenContentPart2Props) => {
  const { repoStarred, settings, updateSettings, version, versionCode } = state;
  return (
    <>
      <View className="items-center mb-8">
        <View className="size-20 rounded-md bg-primary/15 items-center justify-center mb-4">
          <Image
            source={require("~/public/core/icon.png")}
            className="w-full h-full rounded-md"
            resizeMode="contain"
          />
        </View>
        <Text className="text-2xl font-bold text-foreground">Cue</Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground mt-1">
          Version {version} (build {versionCode})
        </Text>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        About the App
      </Text>
      <View className="bg-card border border-border/50 rounded-md p-5 mb-6">
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          Cue is a media streaming and download app that lets you discover
          movies and TV shows, stream or download them via torrents, and watch
          with subtitles. It also supports Chromecast.
        </Text>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        Support Cue
      </Text>
      <View className="bg-card border border-border/50 rounded-md overflow-hidden mb-6">
        <View className="flex-row items-center justify-between p-5">
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              Star Cue reminder
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {repoStarred
                ? "You starred Cue. Thank you for supporting the project."
                : "Shows a card on Home until you star the GitHub repo. Stars help others find Cue."}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
              <Icon as={Star} className="text-primary" size={20} />
            </View>
            <Switch
              checked={settings.starNudgeEnabled !== false}
              onCheckedChange={(value) =>
                updateSettings({ starNudgeEnabled: value })
              }
              accessibilityLabel="Star Cue reminder"
            />
          </View>
        </View>
        <TouchableOpacity
          onPress={() => {
            Linking.openURL(STAR_GUIDE_URL).catch(() => {});
          }}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="How to star Cue"
          className="flex-row items-center justify-between p-5 border-t border-border/10"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              How to star Cue
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              Guide with screenshots and a video
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
              <Icon as={BookOpen} className="text-primary" size={20} />
            </View>
            <Icon
              as={ChevronRight}
              className="text-muted-foreground/50"
              size={18}
            />
          </View>
        </TouchableOpacity>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        Credits
      </Text>
    </>
  );
};
