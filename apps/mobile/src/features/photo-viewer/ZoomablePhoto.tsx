import { memo } from "react";
import { Image, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";
import { useZoomablePhotoState } from "@/features/photo-viewer/use-zoomable-photo";

interface ZoomablePhotoProps {
  uri: string;
  width: number;
  height: number;
  fill?: boolean;
  active: boolean;
  onTap: () => void;
  onZoomChange: (zoomed: boolean) => void;
}

const ZoomablePhotoBase = ({
  uri,
  width,
  height,
  fill = false,
  active,
  onTap,
  onZoomChange,
}: ZoomablePhotoProps) => {
  const { animatedStyle, composed } = useZoomablePhotoState({
    width,
    height,
    active,
    onTap,
    onZoomChange,
  });
  return (
    <GestureDetector gesture={composed}>
      <View
        style={{ width, height }}
        className="items-center justify-center overflow-hidden"
      >
        <Animated.View style={[{ width, height }, animatedStyle]}>
          <Image
            source={{ uri }}
            style={{ width, height }}
            resizeMode={fill ? "cover" : "contain"}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
};

export const ZoomablePhoto = memo(ZoomablePhotoBase);
