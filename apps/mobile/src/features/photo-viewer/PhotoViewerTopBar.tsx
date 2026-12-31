import { Download, Minimize2 } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { FOREGROUND } from "@/lib/colors";

interface PhotoViewerTopBarProps {
  activeIndex: number;
  count: number;
  downloading: boolean;
  onClose: () => void;
  onDownload: () => void;
}

// Controls for the full screen photo. The exit and download buttons sit in
// the top right corner; the photo counter moves to the left when needed.
export const PhotoViewerTopBar = ({
  activeIndex,
  count,
  downloading,
  onClose,
  onDownload,
}: PhotoViewerTopBarProps) => (
  <>
    <View className="flex-row items-center">
      {count > 1 && (
        <View className="rounded-md bg-black/55 px-3 py-1.5">
          <Text className="text-[13px] leading-[18px] font-semibold text-white">
            {activeIndex + 1} / {count}
          </Text>
        </View>
      )}
    </View>
    <View className="flex-row items-center gap-2">
      <HelpTouchable
        help={HELP.photoViewerDownload}
        onPress={onDownload}
        disabled={downloading}
        accessibilityRole="button"
        accessibilityLabel="Download photo"
        accessibilityState={{ busy: downloading }}
        className="size-10 items-center justify-center rounded-md bg-black/55"
        hitSlop={8}
      >
        {downloading ? (
          <ActivityIndicator size="small" color={FOREGROUND} />
        ) : (
          <Icon as={Download} size={20} className="text-white" />
        )}
      </HelpTouchable>
      <HelpTouchable
        help={HELP.photoViewerExit}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Exit full screen photo"
        className="size-10 items-center justify-center rounded-md bg-black/55"
        hitSlop={8}
      >
        <Icon as={Minimize2} size={20} className="text-white" />
      </HelpTouchable>
    </View>
  </>
);
