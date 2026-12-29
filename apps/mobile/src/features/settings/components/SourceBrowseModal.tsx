import { Play, X } from "lucide-react-native";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { BrowseState } from "@/features/settings/components/sources-types";
import { PRIMARY } from "@/lib/colors";
import { useBottomInset } from "@/lib/safe-area";
import { useModalBack } from "@/lib/use-modal-back";

interface SourceBrowseModalProps {
  browse: BrowseState | null;
  onClose: () => void;
  onPlayFile: (uri: string, name: string) => void;
}

export const SourceBrowseModal: React.FC<SourceBrowseModalProps> = ({
  browse,
  onClose,
  onPlayFile,
}) => {
  const sheetBottom = useBottomInset();
  useModalBack(browse != null, onClose);

  return (
    <Modal
      visible={browse != null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View
          className="bg-card border-t border-border rounded-t-md px-5 pt-4 max-h-[80%]"
          style={{ paddingBottom: sheetBottom }}
        >
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-foreground font-bold text-[17px] leading-[24px] flex-1 pr-3">
              {browse?.name ?? "Files"}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close the file list"
              className="size-9 items-center justify-center rounded-xs bg-muted"
            >
              <Icon as={X} size={16} className="text-foreground" />
            </TouchableOpacity>
          </View>

          {browse?.loading ? (
            <View className="items-center py-8">
              <ActivityIndicator color={PRIMARY} />
              <Text className="text-muted-foreground text-[13px] leading-[18px] mt-3">
                Reading the folder…
              </Text>
            </View>
          ) : browse?.error ? (
            <Text className="text-muted-foreground text-[13px] leading-[18px] py-4">
              {browse.error}
            </Text>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {(browse?.files ?? []).map((file) => (
                <TouchableOpacity
                  key={file.url}
                  onPress={() => {
                    onClose();
                    onPlayFile(file.url, file.name);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${file.name}`}
                  className="flex-row items-center gap-3 py-3 border-b border-border/40"
                >
                  <Text
                    numberOfLines={1}
                    className="text-foreground text-[15px] leading-[22px] flex-1"
                  >
                    {file.name}
                  </Text>
                  <Icon as={Play} size={14} className="text-primary" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};
