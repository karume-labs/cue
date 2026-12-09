import { ActivityIndicator, View } from "react-native";
import { Text } from "@/components/ui/text";
import { PRIMARY } from "@/lib/colors";

interface PlayerSpinnerOverlayProps {
  show: boolean;
  dimmed?: boolean;
  /** Visible buffering state: the screen is never a stuck picture (E1). */
  label?: string;
  detail?: string;
}

// Full-screen loading overlay while buffering or switching episodes.
const PlayerSpinnerOverlay: React.FC<PlayerSpinnerOverlayProps> = ({
  show,
  dimmed = false,
  label,
  detail,
}) => {
  if (!show) return null;
  return (
    <View
      className={
        dimmed
          ? "absolute inset-0 items-center justify-center bg-black/50 z-40"
          : "absolute inset-0 items-center justify-center"
      }
      pointerEvents="none"
    >
      <ActivityIndicator size="large" color={PRIMARY} />
      {label && (
        <Text className="text-white/90 text-sm font-semibold mt-3">
          {label}
        </Text>
      )}
      {detail && (
        <Text className="text-white/60 text-xs mt-1 px-10 text-center">
          {detail}
        </Text>
      )}
    </View>
  );
};

export default PlayerSpinnerOverlay;
