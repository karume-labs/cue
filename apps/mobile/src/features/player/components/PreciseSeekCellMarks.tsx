import { Pin } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import {
  CELL_WIDTH,
  type CellMarkLayout,
} from "@/features/player/lib/precise-seek-math";
import { ORCHID } from "@/lib/colors";

interface PreciseSeekCellMarksProps {
  layout: CellMarkLayout;
}

// Moments inside one filmstrip cell: a pin marks the start and an orchid bar
// highlights the range from start to end. The player timeline keeps its old
// plain marks; pins belong to precise seek only.
export const PreciseSeekCellMarks: React.FC<PreciseSeekCellMarksProps> = ({
  layout,
}) => (
  <>
    {layout.segments.map((segment) => (
      <View
        key={`segment-${segment.left}-${segment.width}`}
        pointerEvents="none"
        style={{
          position: "absolute",
          left: segment.left,
          bottom: 0,
          width: segment.width,
          height: 4,
          borderRadius: 2,
          backgroundColor: ORCHID,
          opacity: 0.95,
        }}
      />
    ))}
    {layout.pins.map((pin) => (
      <View
        key={`pin-${pin.left}`}
        pointerEvents="none"
        style={{
          position: "absolute",
          left: Math.max(0, Math.min(CELL_WIDTH - 14, pin.left - 7)),
          top: 3,
          zIndex: 5,
        }}
      >
        <Icon as={Pin} size={14} color={ORCHID} />
      </View>
    ))}
  </>
);
