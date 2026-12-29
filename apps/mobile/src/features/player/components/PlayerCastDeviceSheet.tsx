import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import type { RefObject } from "react";
import { CastContext } from "react-native-google-cast";
import { CastDeviceSheet } from "@/features/player/components/CastDeviceSheet";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlayerCast } from "@/features/player/hooks/use-player-cast";

interface PlayerCastDeviceSheetProps {
  sheetRef: RefObject<BottomSheetModal | null>;
  cast: ReturnType<typeof usePlayerCast>;
  session: ReturnType<typeof usePlaybackSession>;
}

export const PlayerCastDeviceSheet: React.FC<PlayerCastDeviceSheetProps> = ({
  sheetRef,
  cast,
  session,
}) => (
  <CastDeviceSheet
    ref={sheetRef}
    currentDeviceId={
      cast.isCasting ? (cast.castDevice?.deviceId ?? null) : null
    }
    currentDeviceName={
      cast.isCasting ? (cast.castDevice?.friendlyName ?? null) : null
    }
    onSelectDevice={(deviceId) => {
      sheetRef.current?.dismiss();
      CastContext.getSessionManager()
        .startSession(deviceId)
        .catch((error) => console.warn("[cast] session failed", error));
    }}
    onStopCast={() => {
      sheetRef.current?.dismiss();
      session.handleStopCast();
    }}
  />
);
