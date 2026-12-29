import {
  Check,
  Clapperboard,
  Image as ImageIcon,
  Save,
  Scissors,
} from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { getCueDirectoryPath } from "@/services/storage-location";

// Shows where Cue keeps its files. Onboarding sets the default folder itself,
// so there is no folder picker here.
export const FolderSelectionSlide = () => {
  const folder = getCueDirectoryPath();

  return (
    <View className="w-full">
      <View className="bg-card border border-border rounded-md p-4 mb-4">
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          Cue keeps everything inside one folder on your device:
        </Text>
        <View className="mt-3 gap-2.5">
          <View className="flex-row items-center gap-2">
            <Icon as={Clapperboard} size={14} className="text-primary" />
            <Text className="text-[15px] leading-[22px] font-medium text-foreground">
              media/
            </Text>
            <Text className="text-[15px] leading-[22px] text-muted-foreground">
              downloaded movies &amp; shows
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon as={Scissors} size={14} className="text-primary" />
            <Text className="text-[15px] leading-[22px] font-medium text-foreground">
              clips/
            </Text>
            <Text className="text-[15px] leading-[22px] text-muted-foreground">
              saved video clips
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon as={ImageIcon} size={14} className="text-primary" />
            <Text className="text-[15px] leading-[22px] font-medium text-foreground">
              photos/
            </Text>
            <Text className="text-[15px] leading-[22px] text-muted-foreground">
              saved photos
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon as={Save} size={14} className="text-primary" />
            <Text className="text-[15px] leading-[22px] font-medium text-foreground">
              backups/
            </Text>
            <Text className="text-[15px] leading-[22px] text-muted-foreground">
              automatic library backups
            </Text>
          </View>
        </View>
        {folder && (
          <View className="flex-row items-center gap-2 mt-3">
            <Icon as={Check} size={14} className="text-primary" />
            <Text
              className="text-[13px] leading-[18px] text-muted-foreground flex-1 break-all"
              numberOfLines={2}
            >
              {folder}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

FolderSelectionSlide.displayName = "FolderSelectionSlide";
