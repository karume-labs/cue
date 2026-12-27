import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Download, RefreshCw } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, TouchableOpacity, View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { currentVersion } from "@/features/updates/manifest";
import { clearUpdateDownloadNotice } from "@/features/updates/progressNotification";
import {
  cancelDownload,
  checkForUpdates,
  discardDownload,
  installUpdate,
  sizeLabel,
  startDownload,
  takeInstallerOpened,
} from "@/features/updates/service";
import {
  setUpdatesState,
  skipVersion,
  snooze,
  useUpdatesStore,
} from "@/features/updates/store";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

// The whole update life cycle in one sheet: it opens when a newer build
// exists, shows the size before spending mobile data, draws the download, then
// hands the file to the Android installer. "Later" hides it for a day. A
// download keeps running in the background, and the sheet opens again when the
// file is ready.
interface UpdateGateProps {
  /** The branded splash has finished, so a sheet may now open over the app. */
  splashDone: boolean;
}

const SNAP_POINTS = ["58%"];

const UpdateGate: React.FC<UpdateGateProps> = ({ splashDone }) => {
  const colors = useThemeColors();
  // The action buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const phase = useUpdatesStore((s) => s.phase);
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

  const later = () => {
    snooze();
    close();
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior={required ? "none" : "close"}
      />
    ),
    [required],
  );

  const version = currentVersion().version;
  const title =
    phase === "checking"
      ? "Checking for updates"
      : phase === "idle"
        ? "Cue is up to date"
        : phase === "error"
          ? "Could not check for updates"
          : required
            ? "Update Cue to continue"
            : `Cue ${manifest?.version ?? ""} is ready`;

  const body =
    phase === "checking"
      ? "Asking the update server for the newest build."
      : phase === "idle"
        ? `You are on version ${version}, the newest one.`
        : phase === "error"
          ? (error ?? "The update server did not answer.")
          : null;

  const sizeLine =
    manifest && phase !== "idle"
      ? `${sizeLabel(remoteSize)} download${required ? "" : " · mobile data may cost you"}`
      : null;

  const buttonClass =
    "min-h-11 items-center justify-center rounded-md px-4 py-2.5";
  const outlineClass = `${buttonClass} border border-border`;
  const filledClass = `${buttonClass} bg-primary`;
  const labelClass = "text-[15px] leading-[22px] font-semibold text-foreground";
  const filledLabelClass =
    "text-[15px] leading-[22px] font-semibold text-primary-foreground";

  // A tip waits while the update sheet is up: two layers never stack.
  useOverlayRegistration(visible && !blocked);

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={SNAP_POINTS}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose={!required}
      // A drag down closes the sheet, unless the update is required. A
      // programmatic dismiss lands here too, and close() then does nothing.
      onDismiss={() => {
        isPresented.current = false;
        if (!required && !blocked) close();
      }}
    >
      <View style={{ flex: 1 }}>
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 16,
          }}
        >
          <View>
            <View className="mb-3 flex-row items-center gap-3">
              <View className="size-10 items-center justify-center rounded-md bg-primary/15">
                <Icon as={RefreshCw} className="text-primary" size={20} />
              </View>
              <Text className="flex-1 text-[20px] leading-[26px] font-bold text-foreground">
                {title}
              </Text>
            </View>

            {body ? (
              <Text className="mb-3 text-[14px] leading-[20px] text-muted-foreground">
                {body}
              </Text>
            ) : null}

            {phase !== "idle" && phase !== "checking" && phase !== "error" ? (
              <View className="gap-3">
                {manifest?.notes?.length ? (
                  <View className="gap-1">
                    {manifest.notes.map((note) => (
                      <Text
                        key={note}
                        className="text-[14px] leading-[20px] text-muted-foreground"
                      >
                        • {note}
                      </Text>
                    ))}
                  </View>
                ) : null}
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {sizeLine}
                </Text>
                {phase === "downloading" ? (
                  <MediaProgress
                    progress={progress}
                    state="downloading"
                    speed={speed}
                    totalBytes={remoteSize}
                    note="Keeps going if you close this sheet"
                  />
                ) : null}
                {error ? (
                  <Text className="text-[14px] leading-[20px] text-destructive">
                    {error}
                  </Text>
                ) : null}
                {permissionNeeded ? (
                  <View className="rounded-md bg-muted/50 p-3">
                    <Text className="text-[14px] leading-[20px] text-foreground">
                      App installs are off. Turn them on in Settings or in
                      onboarding, then tap Install again.
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {phase === "checking" ? (
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                This takes a second.
              </Text>
            ) : null}
          </View>
        </BottomSheetScrollView>
        <View
          style={{ paddingBottom: sheetBottom }}
          className="border-t border-border/40 px-6 pt-3"
        >
          <View className="flex-row items-center gap-3">
            {phase === "downloading" ? (
              <TouchableOpacity
                onPress={cancelDownload}
                className={`${buttonClass} flex-1 border border-primary/20 bg-primary/20`}
              >
                <Text className="text-[15px] leading-[22px] font-semibold text-primary">
                  Cancel
                </Text>
              </TouchableOpacity>
            ) : null}

            {phase === "checking" ? (
              <TouchableOpacity
                onPress={close}
                className={`${outlineClass} flex-1`}
              >
                <Text className={labelClass}>Close</Text>
              </TouchableOpacity>
            ) : null}

            {!required && (phase === "available" || phase === "ready") ? (
              <TouchableOpacity
                onPress={later}
                className={`${outlineClass} flex-1`}
              >
                <Text className={labelClass}>Later</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "available" || (phase === "ready" && error) ? (
              <TouchableOpacity
                onPress={() => void startDownload()}
                className={`${filledClass} flex-[1.5] flex-row gap-2`}
              >
                <Icon
                  as={Download}
                  size={16}
                  className="text-primary-foreground"
                />
                <Text className={filledLabelClass}>Download</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "ready" && !error ? (
              <TouchableOpacity
                onPress={() =>
                  void installUpdate(() => setPermissionNeeded(true))
                }
                className={`${filledClass} flex-[1.5]`}
              >
                <Text className={filledLabelClass}>Install</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "error" ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={`${filledClass} flex-[1.5]`}
              >
                <Text className={filledLabelClass}>Try again</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "idle" ? (
              <TouchableOpacity
                onPress={close}
                className={`${filledClass} flex-[1.5]`}
              >
                <Text className={filledLabelClass}>Close</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {!required &&
          manifest &&
          (phase === "available" || phase === "ready") ? (
            <TouchableOpacity
              onPress={() => {
                skipVersion(manifest.versionCode);
                close();
              }}
              className="mt-2 self-center py-1"
            >
              <Text className="text-[13px] leading-[18px] text-muted-foreground underline">
                Skip this version
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </BottomSheetModal>
  );
};

export default UpdateGate;
