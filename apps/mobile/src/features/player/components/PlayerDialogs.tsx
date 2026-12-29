import { ScreenTip } from "@/features/onboarding/components/ScreenTip";
import { PlayerFailoverSheet } from "@/features/player/components/PlayerFailoverSheet";
import { usePlaybackFailover } from "@/features/player/hooks/use-playback-failover";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { usePlayerClipRecording } from "@/features/player/hooks/use-player-clip-recording";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import type { Movie } from "@/types/movie";

interface PlayerDialogsProps {
  route: PlayerRoute;
  movie: Movie | undefined;
  state: ReturnType<typeof usePlaybackState>;
  session: ReturnType<typeof usePlaybackSession>;
  recording: ReturnType<typeof usePlayerClipRecording>;
  onTipVisibilityChange: (visible: boolean) => void;
}

export const PlayerDialogs: React.FC<PlayerDialogsProps> = ({
  route,
  movie,
  state,
  session,
  recording,
  onTipVisibilityChange,
}) => {
  const failover = usePlaybackFailover({ route, movie, state, session });

  return (
    <>
      <PlayerFailoverSheet
        open={failover.isStreamError}
        title={state.playbackError?.title ?? ""}
        message={state.playbackError?.message ?? ""}
        canTryNext={failover.canTryNext}
        exhausted={failover.exhausted}
        trying={failover.trying}
        onTryNext={failover.tryNext}
        onChooseSource={failover.chooseSource}
        onClose={failover.close}
      />

      <MessageSheet
        open={state.playbackError != null && !failover.isStreamError}
        title={state.playbackError?.title ?? ""}
        message={state.playbackError?.message ?? ""}
        onOpenChange={(open) => {
          if (!open) {
            state.setPlaybackError(null);
            session.handleBack();
          }
        }}
      />

      <ConfirmSheet
        open={recording.confirmDiscardClip}
        title="Discard the recording?"
        message="It has not been saved, so the marked moments are lost. The video keeps playing."
        actions={[
          {
            label: "Keep recording",
            variant: "outline",
            onPress: () => recording.setConfirmDiscardClip(false),
          },
          {
            label: "Discard",
            variant: "destructive",
            onPress: () => {
              recording.setConfirmDiscardClip(false);
              recording.clearMarks();
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) recording.setConfirmDiscardClip(false);
        }}
      />

      <ConfirmSheet
        open={state.showResumeDialog}
        title="Resume playback?"
        message={`You left off at ${state.resumeTimeLabel}.`}
        actions={[
          {
            label: "Resume",
            onPress: () => state.setResumeMode("resume"),
          },
          {
            label: "Start over",
            variant: "outline",
            onPress: () => state.setResumeMode("restart"),
          },
        ]}
        onOpenChange={state.setShowResumeDialog}
      />

      {/* The end card owns the bottom of the player, so the tip waits. */}
      <ScreenTip
        tipId="player"
        path="/player"
        inline
        bottom={88}
        active={!state.ended}
        onVisibilityChange={onTipVisibilityChange}
      />
    </>
  );
};
