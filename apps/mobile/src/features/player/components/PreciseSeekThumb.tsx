import { Film } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { PreciseSeekCellMarks } from "@/features/player/components/PreciseSeekCellMarks";
import {
  CELL_HEIGHT,
  CELL_WIDTH,
  cellMarkLayout,
} from "@/features/player/lib/precise-seek-math";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";
import { formatTime } from "@/lib/format";
import { thumbnailAt } from "@/services/media/thumbnails";

interface PreciseSeekThumbProps {
  index: number;
  time: number;
  duration: number;
  active: boolean;
  shouldLoad: boolean;
  thumbnailSource?: string | null;
  marks: TimelineMark[];
  onPress: (time: number) => void;
}

// One filmstrip cell. Its frame is fetched only when the cell nears the
// playhead, with a placeholder until the frame arrives.
export const PreciseSeekThumb: React.FC<PreciseSeekThumbProps> = ({
  index,
  time,
  duration,
  active,
  shouldLoad,
  thumbnailSource,
  marks,
  onPress,
}) => {
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!shouldLoad || uri || failed || !thumbnailSource) return;
    let alive = true;
    thumbnailAt({ sourceUri: thumbnailSource, seconds: time })
      .then((next) => {
        if (!alive) return;
        if (next) setUri(next);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [shouldLoad, uri, failed, thumbnailSource, time]);

  const markLayout = cellMarkLayout(marks, index, duration);
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress(time)}
      accessibilityRole="button"
      accessibilityLabel={`Seek to ${formatTime(time)}`}
      style={{ width: CELL_WIDTH, height: CELL_HEIGHT }}
    >
      <View
        className="flex-1 rounded-md overflow-hidden bg-secondary items-center justify-center"
        style={{ marginHorizontal: 2 }}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <Icon as={Film} size={16} className="text-muted-foreground" />
        )}
        {active && (
          <View
            pointerEvents="none"
            className="absolute inset-0 rounded-md border-2 border-primary"
          />
        )}
      </View>
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, top: 0, bottom: 0 }}
      >
        <PreciseSeekCellMarks layout={markLayout} />
      </View>
    </TouchableOpacity>
  );
};
