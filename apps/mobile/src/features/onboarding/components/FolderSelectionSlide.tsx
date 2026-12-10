import { Check, Clapperboard, FolderOpen, Save } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import {
  getCueDirectoryPath,
  pickCueDirectory,
} from "@/services/StorageLocation";

interface FolderSelectionSlideProps {
  onFolderSelected?: (path: string | null) => void;
}

export const FolderSelectionSlide: React.FC<FolderSelectionSlideProps> = ({
  onFolderSelected,
}) => {
  const [folder, setFolder] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFolder(getCueDirectoryPath() ?? null);
  }, []);

  const handlePick = useCallback(async () => {
    setBusy(true);
    try {
      const path = await pickCueDirectory();
      setFolder(path);
      onFolderSelected?.(path);
    } finally {
      setBusy(false);
    }
  }, [onFolderSelected]);

  return (
    <View className="w-full">
      <View className="bg-card border border-border rounded-xl p-4 mb-4">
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
          <Text
            className="text-[13px] leading-[18px] text-muted-foreground mt-3 break-all"
            numberOfLines={2}
          >
            {folder}
          </Text>
        )}
      </View>
      <Button
        variant={folder ? "secondary" : "outline"}
        onPress={handlePick}
        disabled={busy}
        className="w-full min-h-12 py-3 rounded-md"
      >
        {folder && (
          <Icon
            as={Check}
            size={16}
            className={cn("text-secondary-foreground")}
          />
        )}
        {!folder && (
          <Icon as={FolderOpen} size={16} className="text-primary-foreground" />
        )}
        <Text
          className="font-semibold text-[22px] leading-[28px]"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {busy
            ? "Opening folder picker…"
            : folder
              ? "Change folder"
              : "Choose a folder"}
        </Text>
      </Button>
      {!folder && (
        <Text className="text-[13px] leading-[18px] text-muted-foreground text-center mt-3">
          If you skip this, a{" "}
          <Text className="font-semibold text-foreground">Cue</Text> folder will
          be created at the root of your{" "}
          <Text className="font-semibold text-foreground">
            Internal Storage
          </Text>
          . Pick a folder below to choose a different location.
        </Text>
      )}
    </View>
  );
};
