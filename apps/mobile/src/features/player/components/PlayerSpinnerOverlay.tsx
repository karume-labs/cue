import { Image, StyleSheet, View } from "react-native";
import { PlayerLoadingSpinner } from "@/features/player/components/PlayerLoadingSpinner";

interface PlayerSpinnerOverlayProps {
  show: boolean;
  dimmed?: boolean;
  imageUri?: string;
  playerFit?: string;
}

// Full-screen loading overlay while buffering or switching episodes. A dimmed
// episode still or poster fills the player behind a spinner; without art it is
// the plain spinner over the video (or black while switching).
export const PlayerSpinnerOverlay: React.FC<PlayerSpinnerOverlayProps> = ({
  show,
  dimmed = false,
  imageUri,
  playerFit = "fit",
}) => {
  if (!show) return null;
  const raised = dimmed || Boolean(imageUri);
  return (
    <View
      className={`absolute inset-0 items-center justify-center ${raised ? "z-40" : ""}`}
      pointerEvents="none"
    >
      {imageUri ? (
        <>
          <View className="absolute inset-0 bg-black" />
          <Image
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFill}
            resizeMode={playerFit === "fill" ? "cover" : "contain"}
          />
          <View className="absolute inset-0 bg-black/50" />
        </>
      ) : dimmed ? (
        <View className="absolute inset-0 bg-black/50" />
      ) : null}
      <PlayerLoadingSpinner />
    </View>
  );
};
