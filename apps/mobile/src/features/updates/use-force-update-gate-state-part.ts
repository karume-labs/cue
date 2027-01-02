import { useEffect, useState } from "react";
import { BackHandler } from "react-native";
import type {
  ForceUpdateGateProps,
  GateAction,
} from "@/features/updates/gate-types";
import { currentVersion } from "@/features/updates/manifest";
import { updatesBehind } from "@/features/updates/release-history";
import {
  cancelDownload,
  checkForUpdates,
  sizeLabel,
  skipLaunchUpdate,
} from "@/features/updates/service";
import { useUpdatesStore } from "@/features/updates/store";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useThemeColors } from "@/lib/use-theme-colors";
import { StreamService } from "@/services/stream-service";

export const useForceUpdateGateStatePart = (props: ForceUpdateGateProps) => {
  const { splashDone } = props;
  const colors = useThemeColors();
  const hardBlocked = useUpdatesStore((s) => s.hardBlocked);
  const required = useUpdatesStore((s) => s.required);
  // Latched at launch: an update found later waits for the next app start,
  // so the user is never taken off a screen they are already using.
  const launchBlocked = useUpdatesStore((s) => s.launchBlocked);
  const launchPrompt = useUpdatesStore((s) => s.launchPrompt);
  const manifest = useUpdatesStore((s) => s.manifest);
  const releases = useUpdatesStore((s) => s.releases);
  const phase = useUpdatesStore((s) => s.phase);
  const progress = useUpdatesStore((s) => s.progress);
  const speed = useUpdatesStore((s) => s.speed);
  const error = useUpdatesStore((s) => s.error);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const apkKey = useUpdatesStore((s) => s.apkKey);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const blocked = launchBlocked && hardBlocked;
  const show = (blocked || launchPrompt) && splashDone;
  // Only a build within 10 releases may be skipped. A required build or a
  // hard block keeps the app closed until it is updated.
  const forced = blocked || required;
  const skippable = !forced;

  // Hardware back skips a normal launch prompt. A forced gate keeps the back
  // press so the app under it is never shown.
  useEffect(() => {
    if (!show) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (skippable) skipLaunchUpdate();
        return true;
      },
    );
    return () => subscription.remove();
  }, [show, skippable]);

  // Stop any stream or audio that was running when the block took over.
  useEffect(() => {
    if (!show) return;
    void StreamService.cleanupAllStreams();
  }, [show]);

  useEffect(() => {
    if (phase !== "ready") setPermissionNeeded(false);
  }, [phase]);

  useOverlayRegistration(show);

  const current = currentVersion();
  const history = releases.length > 0 ? releases : manifest ? [manifest] : [];
  const behind = manifest ? updatesBehind(history, current) : 0;
  const behindText =
    behind === 1 ? "1 update behind" : `${behind} updates behind`;
  const sizeLine =
    manifest && phase !== "idle" && phase !== "checking"
      ? `${sizeLabel(remoteSize)} download · mobile data may cost you`
      : null;
  const canInstall = Boolean(apkKey && manifest);

  // The main action always sits on the right and takes more width; any second
  // action sits on the left. While checking or downloading there is no main
  // action, so a second tap cannot start the same work twice.
  const secondary: GateAction | null = skippable
    ? { label: "Skip", onPress: skipLaunchUpdate }
    : phase === "available" && canInstall
      ? {
          label: "Check for updates",
          onPress: () => void checkForUpdates(true),
        }
      : phase === "downloading"
        ? {
            label: "Cancel download",
            destructive: true,
            onPress: cancelDownload,
          }
        : null;
  return {
    colors,
    manifest,
    phase,
    progress,
    speed,
    error,
    remoteSize,
    permissionNeeded,
    setPermissionNeeded,
    show,
    forced,
    skippable,
    current,
    behindText,
    sizeLine,
    canInstall,
    secondary,
  };
};
