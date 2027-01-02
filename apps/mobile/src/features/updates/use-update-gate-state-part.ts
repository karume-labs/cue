import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { UpdateGateProps } from "@/features/updates/gate-types";
import { clearUpdateDownloadNotice } from "@/features/updates/progress-notification";
import {
  checkForUpdates,
  discardDownload,
  takeInstallerOpened,
} from "@/features/updates/service";
import { setUpdatesState, useUpdatesStore } from "@/features/updates/store";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useUpdateGateStatePart = (props: UpdateGateProps) => {
  const { splashDone } = props;
  const colors = useThemeColors();
  // The action buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("86%");
  const sheetRef = useRef<BottomSheetModal>(null);
  const phase = useUpdatesStore((s) => s.phase);
  const releases = useUpdatesStore((s) => s.releases);
  const manifest = useUpdatesStore((s) => s.manifest);
  const progress = useUpdatesStore((s) => s.progress);
  const speed = useUpdatesStore((s) => s.speed);
  const error = useUpdatesStore((s) => s.error);
  const required = useUpdatesStore((s) => s.required);
  const hardBlocked = useUpdatesStore((s) => s.hardBlocked);
  const launchPrompt = useUpdatesStore((s) => s.launchPrompt);
  const visible = useUpdatesStore((s) => s.visible);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  // The full-screen gate owns the launch prompt and a hard block, so the sheet
  // must stay hidden while either one is up.
  const blocked = hardBlocked || launchPrompt;

  // Ask right away while the branded splash is still showing. A hard block is
  // then known before the first screen is usable, and a normal sheet waits for
  // splashDone. The splash holds until this check finishes.
  useEffect(() => {
    // Remove a progress notice left behind if the last download process ended.
    void clearUpdateDownloadNotice();
    void checkForUpdates();
  }, []);

  // Coming back to the app is a natural moment to look again, but the store
  // keeps it to one check every few hours.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      // A check on return to the app stays quiet: it never opens a sheet over
      // a screen the user is already using.
      if (state === "active") void checkForUpdates(false, false);
    });
    return () => subscription.remove();
  }, []);

  // Coming back from the installer means the user chose "Cancel" there, or the
  // install finished. Either way the file is done with; a new copy is offered
  // on the next check. This must not run on every return to the app, or a
  // download that finished in the background would be thrown away.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !takeInstallerOpened()) return;
      // A launch gate keeps the downloaded file so the user can tap Install
      // again after cancelling the Android installer.
      const updates = useUpdatesStore.getState();
      if (updates.hardBlocked || updates.launchPrompt) return;
      void discardDownload();
    });
    return () => subscription.remove();
  }, []);

  // The sheet library locks a modal that is dismissed before it was presented:
  // its status then stays "dismissing", and every later present() draws
  // nothing. So dismiss() runs only while the sheet is really open, and a
  // finished dismiss clears the mark first.
  const isPresented = useRef(false);
  useEffect(() => {
    if (blocked || !splashDone) {
      if (isPresented.current) {
        isPresented.current = false;
        sheetRef.current?.dismiss();
      }
      return;
    }
    if (visible && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!visible && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible, blocked, splashDone]);

  const close = () => {
    const updates = useUpdatesStore.getState();
    if (!updates.visible) return;
    setUpdatesState({ visible: false });
    // A download keeps going after the sheet closes. Only a finished file is
    // dropped here; a running download is kept for the next open.
    if (updates.phase === "ready") void discardDownload();
    setPermissionNeeded(false);
  };
  return {
    colors,
    sheetBottom,
    snapPoints,
    sheetRef,
    phase,
    releases,
    manifest,
    progress,
    speed,
    error,
    required,
    visible,
    remoteSize,
    permissionNeeded,
    setPermissionNeeded,
    blocked,
    isPresented,
    close,
  };
};
