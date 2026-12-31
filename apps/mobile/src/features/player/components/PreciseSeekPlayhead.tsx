import { View } from "react-native";
import { PRIMARY } from "@/lib/colors";

interface PreciseSeekPlayheadProps {
  width: number;
}

// Fixed centre playhead: the strip scrolls beneath it, so the frame under
// this line is the selected one.
export const PreciseSeekPlayhead: React.FC<PreciseSeekPlayheadProps> = ({
  width,
}) => (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      top: 0,
      bottom: 0,
      left: Math.max(0, width / 2 - 1),
      width: 2,
      borderRadius: 1,
      backgroundColor: PRIMARY,
      zIndex: 10,
      elevation: 10,
    }}
  >
    <View
      style={{
        alignSelf: "center",
        marginTop: -2,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: PRIMARY,
      }}
    />
  </View>
);
