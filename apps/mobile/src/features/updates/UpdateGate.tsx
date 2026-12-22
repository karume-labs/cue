import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Download, RefreshCw } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { openInstallSettings } from "@/features/updates/installer";
import { currentVersion } from "@/features/updates/manifest";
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
import { APP_PACKAGE } from "@/lib/constants";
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

const UpdateGate: React.FC<UpdateGateProps> = ({ splashDone }) => {
  const colors = useThemeColors();
  // The action buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const phase = useUpdatesStore((s) => s.phase);
  const manifest = useUpdatesStore((s) => s.manifest);
  const progress = useUpdatesStore((s) => s.progress);
  const error = useUpdatesStore((s) => s.error);
  const required = useUpdatesStore((s) => s.required);
  const hardBlocked = useUpdatesStore((s) => s.hardBlocked);
  const visible = useUpdatesStore((s) => s.visible);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const snapPoints = useMemo(() => ["58%"], []);

  // Ask while the branded splash is still showing. A hard block is then known
  // before the first screen is usable, and a normal sheet waits for splashDone.
  useEffect(() => {
    const timer = setTimeout(() => {
      void checkForUpdates();
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Coming back to the app is a natural moment to look again, but the store
  // keeps it to one check every few hours.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void checkForUpdates();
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
      // In a hard block the full-screen gate keeps the downloaded file so the
      // user can tap Install again after cancelling the Android installer.
      if (useUpdatesStore.getState().hardBlocked) return;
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
    // The hard block owns the screen: never show the bottom sheet at the same
    // time, and never show any sheet over the splash.
    if (hardBlocked || !splashDone) {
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
  }, [visible, hardBlocked, splashDone]);

  const close = () => {
    if (!useUpdatesStore.getState().visible) return;
    setUpdatesState({ visible: false });
    // A download keeps going after the sheet closes. Only a finished file is
    // dropped here; a running download is kept for the next open.
    if (phase === "ready") void discardDownload();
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
    "min-h-11 items-center justify-center rounded-lg px-4 py-2.5";
  const outlineClass = `${buttonClass} border border-border`;
  const filledClass = `${buttonClass} bg-primary`;
  const labelClass = "text-[15px] leading-[22px] font-semibold text-foreground";
  const filledLabelClass =
    "text-[15px] leading-[22px] font-semibold text-primary-foreground";

  // A tip waits while the update sheet is up: two layers never stack.
  useOverlayRegistration(visible && !hardBlocked);

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose={!required}
      // A drag down closes the sheet, unless the update is required. A
      // programmatic dismiss lands here too, and close() then does nothing.
      onDismiss={() => {
        isPresented.current = false;
        if (!required && !hardBlocked) close();
      }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: sheetBottom,
        }}
      >
        <View>
          <View className="mb-3 flex-row items-center gap-3">
            <View className="size-10 items-center justify-center rounded-full bg-primary/15">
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
                <View className="gap-2">
                  <View className="h-2 overflow-hidden rounded-full bg-muted">
                    <View
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </View>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {Math.round(progress * 100)}% downloaded · keeps going if
                    you close this sheet
                  </Text>
                </View>
              ) : null}
              {error ? (
                <Text className="text-[14px] leading-[20px] text-destructive">
                  {error}
                </Text>
              ) : null}
              {permissionNeeded ? (
                <View className="gap-2 rounded-lg bg-muted/50 p-3">
                  <Text className="text-[14px] leading-[20px] text-foreground">
                    Android needs your permission before Cue can install the
                    update.
                  </Text>
                  <TouchableOpacity
                    onPress={() => void openInstallSettings(APP_PACKAGE)}
                    className={`self-start ${filledClass}`}
                  >
                    <Text className={filledLabelClass}>Allow installs</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}

          {phase === "checking" ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              This takes a second.
            </Text>
          ) : null}

          <View className="mt-4 flex-row flex-wrap items-center gap-3">
            {phase === "downloading" ? (
              <TouchableOpacity
                onPress={cancelDownload}
                className={outlineClass}
              >
                <Text className={labelClass}>Cancel</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "checking" ? (
              <TouchableOpacity onPress={close} className={outlineClass}>
                <Text className={labelClass}>Close</Text>
              </TouchableOpacity>
            ) : null}

            {!required && (phase === "available" || phase === "ready") ? (
              <TouchableOpacity onPress={later} className={outlineClass}>
                <Text className={labelClass}>Later</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "available" || (phase === "ready" && error) ? (
              <TouchableOpacity
                onPress={() => void startDownload()}
                className={`${filledClass} flex-row gap-2`}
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
                className={filledClass}
              >
                <Text className={filledLabelClass}>Install</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "error" ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={filledClass}
              >
                <Text className={filledLabelClass}>Try again</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "idle" ? (
              <TouchableOpacity onPress={close} className={filledClass}>
                <Text className={filledLabelClass}>Close</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {!required && phase === "available" && manifest ? (
            <TouchableOpacity
              onPress={() => {
                skipVersion(manifest.versionCode);
                close();
              }}
              className="mt-4 self-center py-1"
            >
              <Text className="text-[13px] leading-[18px] text-muted-foreground underline">
                Skip this version
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};

export default UpdateGate;
