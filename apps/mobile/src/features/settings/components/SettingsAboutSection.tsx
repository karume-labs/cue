import { ChevronRight, Info } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import {
  SettingsSearchGroup,
  SettingsSearchItem,
} from "@/features/settings/components/SettingsSearchProvider";
import { router } from "@/lib/navigation";

export const SettingsAboutSection = () => (
  <SettingsSearchGroup ids={["about"]}>
    <View className="mt-8 px-5">
      <View className="bg-card border border-border/50 rounded-md overflow-hidden">
        <SettingsSearchItem id="about">
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/settings/about")}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-1 pr-3">
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                About
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                App info and developer
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={Info} className="text-primary" size={20} />
              </View>
              <Icon
                as={ChevronRight}
                className="text-muted-foreground/50"
                size={18}
              />
            </View>
          </TouchableOpacity>
        </SettingsSearchItem>
      </View>
    </View>
  </SettingsSearchGroup>
);
