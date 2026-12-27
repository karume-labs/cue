import {
  Check,
  Clapperboard,
  FolderOpen,
  Image as ImageIcon,
  Save,
  Scissors,
} from "lucide-react-native";
import { forwardRef, useImperativeHandle, useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  getCueDirectoryPath,
  pickCueDirectory,
} from "@/services/StorageLocation";

export const FOLDER_STEP_ICON = FolderOpen;
export const FOLDER_ICON = Clapperboard;

export interface FolderSelectionSlideHandle {
  /** Opens the folder picker. Returns the chosen path, or null. */
  pick: () => Promise<string | null>;
}

interface FolderSelectionSlideProps {
  onFolderSelected?: (path: string | null) => void;
}

// Shows where Cue keeps its files. It has no button of its own: the one
// onboarding CTA opens the folder picker and then moves to the next step.
export const FolderSelectionSlide = forwardRef<
  FolderSelectionSlideHandle,
  FolderSelectionSlideProps
>(({ onFolderSelected }, ref) => {
  const [folder, setFolder] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );

  useImperativeHandle(ref, () => ({
    pick: async () => {
      const path = await pickCueDirectory();
      if (path) {
        setFolder(path);
        onFolderSelected?.(path);
      }
      return path ?? null;
    },
  }));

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
});

FolderSelectionSlide.displayName = "FolderSelectionSlide";
