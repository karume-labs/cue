import type { Film } from "lucide-react-native";
import { Image, View } from "react-native";
import { Icon } from "@/components/ui/Icon";

// A still from inside the range. When no frame could be picked (the source is
// gone), the episode still from TMDB stands in, and then a plain badge.
interface MomentThumbProps {
  frameUri?: string;
  stillUrl?: string;
  icon: typeof Film;
}

export const MomentThumb: React.FC<MomentThumbProps> = ({
  frameUri,
  stillUrl,
  icon,
}) => {
  const uri = frameUri ?? stillUrl;
  return (
    <View className="w-full h-full rounded-md overflow-hidden bg-muted items-center justify-center">
      {uri ? (
        <Image
          source={{ uri }}
          className="absolute inset-0 w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <Icon as={icon} size={18} className="text-muted-foreground" />
      )}
    </View>
  );
};
