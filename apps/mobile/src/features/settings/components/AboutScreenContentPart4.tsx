import { ChevronRight } from "lucide-react-native";
import { Image, Linking, TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { TMDB_ATTRIBUTION_URL, TVMAZE_URL } from "@/lib/constants";
import { router } from "@/lib/navigation";

export const AboutScreenContentPart4 = () => {
  return (
    <>
      <View className="bg-card border border-border/50 rounded-md p-5 mb-6 gap-2">
        {/* Wording and link follow the TMDB attribution guide. */}
        <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
          TMDB
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </Text>
        <Button
          variant="link"
          className="self-start px-0"
          accessibilityLabel="TMDB logos and attribution"
          onPress={() => Linking.openURL(TMDB_ATTRIBUTION_URL)}
        >
          <Text>themoviedb.org · logos and attribution</Text>
        </Button>
        <View className="h-px bg-border/40 my-2" />
        {/* TVmaze API terms: credit TVmaze and link back to it. */}
        <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
          TVmaze
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          Episode lists also use data from TVmaze.
        </Text>
        <Button
          variant="link"
          className="self-start px-0"
          accessibilityLabel="TVmaze"
          onPress={() => Linking.openURL(TVMAZE_URL)}
        >
          <Text>tvmaze.com</Text>
        </Button>
      </View>

      <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
        Made by
      </Text>
      <View className="bg-card border border-border/50 rounded-md overflow-hidden mb-6">
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/settings/attributions")}
          activeOpacity={0.7}
          accessibilityLabel="Karume Labs"
          className="flex-row items-center justify-between p-5"
        >
          <View className="flex-1 pr-3">
            <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
              Karume Labs
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              About Karume Labs
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="size-11 items-center justify-center">
              <Image
                source={require("~/assets/credits/karume.png")}
                style={{ width: 36, height: 36 }}
                resizeMode="contain"
              />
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
        Updates
      </Text>
    </>
  );
};
