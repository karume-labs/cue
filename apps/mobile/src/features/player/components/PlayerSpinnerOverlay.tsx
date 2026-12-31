import { View } from "react-native";
import { PlayerLoadingSpinner } from "@/features/player/components/PlayerLoadingSpinner";

interface PlayerSpinnerOverlayProps {
  show: boolean;
  dimmed?: boolean;
}

// Full-screen loading spinner. While buffering the current video frame stays
// visible behind it; switching episodes adds a dim layer over the player.
export const PlayerSpinnerOverlay: React.FC<PlayerSpinnerOverlayProps> = ({
  show,
  dimmed = false,
}) => {
  if (!show) return null;
  return (
    <View
      className={`absolute inset-0 items-center justify-center ${dimmed ? "z-40" : ""}`}
      pointerEvents="none"
    >
      {dimmed ? <View className="absolute inset-0 bg-black/50" /> : null}
      <PlayerLoadingSpinner />
    </View>
  );
};
