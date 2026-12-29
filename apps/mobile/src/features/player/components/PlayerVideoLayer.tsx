import { StyleSheet, View } from "react-native";
import Video, {
  type OnPictureInPictureStatusChangedData,
} from "react-native-video";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { useSubtitleSession } from "@/features/player/hooks/use-subtitle-session";

type VideoProps = React.ComponentProps<typeof Video>;

interface PlayerVideoLayerProps {
  state: ReturnType<typeof usePlaybackState>;
  session: ReturnType<typeof usePlaybackSession>;
  subs: ReturnType<typeof useSubtitleSession>;
  videoKey: string;
  playerFit: string;
  tipVisible: boolean;
  orientationReady: boolean;
  pipRevision: number;
  isCasting: boolean;
  metaTitle: string;
  artist: string;
  imageUri?: string;
  subtitleStyle: VideoProps["subtitleStyle"];
  onPictureInPictureStatusChanged: (
    data: OnPictureInPictureStatusChangedData,
  ) => void;
}

export const PlayerVideoLayer: React.FC<PlayerVideoLayerProps> = ({
  state,
  session,
  subs,
  videoKey,
  playerFit,
  tipVisible,
  orientationReady,
  pipRevision,
  isCasting,
  metaTitle,
  artist,
  imageUri,
  subtitleStyle,
  onPictureInPictureStatusChanged,
}) => {
  if (!state.videoSource || isCasting) return null;

  return (
    <View
      pointerEvents="none"
      // A PiP round trip can leave the surface blank. This tiny change
      // makes the system draw it again, without reloading the video.
      style={[
        StyleSheet.absoluteFill,
        { opacity: pipRevision % 2 === 0 ? 1 : 0.999 },
      ]}
    >
      <Video
        // A new key makes a new player when the file inside a pack changes,
        // so the next episode never reuses the old, ended instance (D2).
        key={videoKey}
        ref={state.videoRef}
        // Let taps through: on Android the video surface sat above the
        // gesture layer, so taps on the picture itself did nothing (D5).
        pointerEvents="none"
        useTextureView
        source={{
          uri: state.videoSource,
          // Title, artist and art for the lock screen and the media
          // notification. Without them the controls show a bare file name.
          metadata: {
            title: metaTitle,
            artist,
            imageUri,
          },
        }}
        style={StyleSheet.absoluteFill}
        resizeMode={playerFit === "fill" ? "cover" : "contain"}
        paused={
          !state.isPlaying ||
          state.isPreparing ||
          state.showResumeDialog ||
          tipVisible ||
          !orientationReady
        }
        rate={state.rate}
        selectedTextTrack={subs.videoTextTrack}
        subtitleStyle={subtitleStyle}
        playInBackground
        // The media notification and the lock screen controls on Android,
        // and the Now Playing panel on iOS.
        showNotificationControls
        enterPictureInPictureOnLeave
        onPictureInPictureStatusChanged={onPictureInPictureStatusChanged}
        onProgress={session.handleProgress}
        onLoad={session.handleLoad}
        onBuffer={session.handleBuffer}
        onError={session.handleError}
        onEnd={session.handleEnd}
        onLoadStart={() => state.setIsBuffering(true)}
        progressUpdateInterval={1000}
      />
    </View>
  );
};
