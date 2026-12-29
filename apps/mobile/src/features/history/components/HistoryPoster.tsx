import { Film } from "lucide-react-native";
import { Image, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";

interface HistoryPosterProps {
  cover?: string;
  title: string;
  onOpen: () => void;
}

export const HistoryPoster: React.FC<HistoryPosterProps> = ({
  cover,
  title,
  onOpen,
}) => (
  <TouchableOpacity
    onPress={onOpen}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={`Open ${title}`}
  >
    <View className="w-[72px] h-[108px] rounded-md overflow-hidden bg-muted items-center justify-center">
      {cover ? (
        <Image
          source={{ uri: cover }}
          className="w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <Icon as={Film} size={20} className="text-muted-foreground" />
      )}
    </View>
  </TouchableOpacity>
);
