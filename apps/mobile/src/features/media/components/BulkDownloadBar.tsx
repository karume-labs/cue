import { Download } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useBottomInset } from "@/lib/safe-area";

interface BulkDownloadBarProps {
  count: number;
  /** True while the selected torrents are still starting. */
  busy?: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onDownload: () => void;
}

export const BulkDownloadBar = ({
  count,
  busy = false,
  onSelectAll,
  onClear,
  onDownload,
}: BulkDownloadBarProps) => {
  // The Download button clears the phone's navigation bar.
  const bottom = useBottomInset(16);

  return (
    <View
      className="border-t border-border/60 bg-popover px-5 pt-3"
      style={{ paddingBottom: bottom }}
    >
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
          {count} selected
        </Text>
        <View className="flex-row items-center gap-4">
          <TouchableOpacity onPress={onSelectAll}>
            <Text className="text-primary text-[15px] leading-[22px] font-semibold">
              Select all
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClear}>
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-semibold">
              Deselect all
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <Button
        onPress={onDownload}
        loading={busy}
        accessibilityLabel={`Download ${count} selected`}
        className="h-12 rounded-md"
      >
        <Text className="font-bold text-[15px] leading-[22px]">
          Download ({count})
        </Text>
        <Icon as={Download} size={18} className="text-primary-foreground" />
      </Button>
    </View>
  );
};
