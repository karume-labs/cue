import { Star } from "lucide-react-native";
import { Linking, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { toast } from "@/features/shared/store/toast-store";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { REPO_URL, STAR_GUIDE_URL } from "@/lib/constants";
import { router } from "@/lib/navigation";

// A gentle card on Home that asks for a GitHub star. It leaves for good once
// the user says they starred the repo, or when the Settings switch is off.
export const StarRepoNudge = () => {
  const enabled = useAppStore(
    (state) => state.settings.starNudgeEnabled !== false,
  );
  const repoStarred = useAppStore((state) => state.repoStarred);
  const markRepoStarred = useAppStore((state) => state.markRepoStarred);

  if (!enabled || repoStarred) return null;

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  const confirmStarred = () => {
    markRepoStarred();
    toast("Thanks for starring Cue.", "success");
  };

  return (
    <View className="mx-4 mt-4 mb-4 rounded-md border border-primary/30 bg-card p-4">
      <View className="flex-row items-start gap-3">
        <View className="size-10 rounded-md bg-primary/15 items-center justify-center">
          <Icon as={Star} size={20} className="text-primary fill-primary" />
        </View>
        <View className="flex-1">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            Star Cue on GitHub
          </Text>
          <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1">
            Stars help more people find Cue and show that it is worth building.
            If Cue is useful to you, add a star to the repo.
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2 mt-3">
        <TouchableOpacity
          onPress={confirmStarred}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="I starred Cue on GitHub"
          className="flex-1 min-h-10 items-center justify-center rounded-md border border-border bg-muted/50 px-4"
        >
          <Text className="text-foreground font-bold text-[13px] leading-[18px]">
            I starred it
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => openUrl(REPO_URL)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Star Cue on GitHub"
          className="flex-[1.5] min-h-10 flex-row items-center justify-center gap-2 rounded-md bg-primary px-3"
        >
          <Text className="text-primary-foreground font-bold text-[13px] leading-[18px]">
            Star on GitHub
          </Text>
          <Icon
            as={Star}
            size={14}
            className="text-primary-foreground fill-primary-foreground"
          />
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center justify-between gap-3 mt-2">
        <TouchableOpacity
          onPress={() => openUrl(STAR_GUIDE_URL)}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="How to star Cue"
          className="py-1"
        >
          <Text className="text-primary font-semibold text-[13px] leading-[18px]">
            How to star
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/settings/about")}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="Open Settings to turn off the star reminder"
          className="flex-1 items-end py-1"
        >
          <Text className="text-right text-muted-foreground text-[12px] leading-[16px]">
            You can turn this off in{" "}
            <Text className="font-semibold text-primary underline">
              Settings
            </Text>
            .
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
