import { Download, RefreshCw } from "lucide-react-native";
import { useEffect, useState } from "react";
import { AppState, TouchableOpacity, View } from "react-native";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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
} from "@/features/updates/service";
import {
  setUpdatesState,
  skipVersion,
  snooze,
  useUpdatesStore,
} from "@/features/updates/store";
import { APP_PACKAGE } from "@/lib/constants";
import { useOverlayRegistration } from "@/lib/overlayGate";

// The whole update life cycle in one dialog: it opens when a newer build
// exists, shows the size before spending mobile data, draws the download, then
// hands the file to the Android installer. "Later" hides it for a day.
const UpdateGate: React.FC = () => {
  const phase = useUpdatesStore((s) => s.phase);
  const manifest = useUpdatesStore((s) => s.manifest);
  const progress = useUpdatesStore((s) => s.progress);
  const error = useUpdatesStore((s) => s.error);
  const required = useUpdatesStore((s) => s.required);
  const visible = useUpdatesStore((s) => s.visible);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const downloadedPath = useUpdatesStore((s) => s.downloadedPath);
  const [permissionNeeded, setPermissionNeeded] = useState(false);

  // Startup check, once the first screen is up: the app must never open a
  // dialog over the splash.
  useEffect(() => {
    const timer = setTimeout(() => {
      void checkForUpdates();
    }, 2500);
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
  // on the next check.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !downloadedPath) return;
      void discardDownload();
    });
    return () => subscription.remove();
  }, [downloadedPath]);

  const close = () => {
    setUpdatesState({ visible: false });
    if (phase === "ready") void discardDownload();
    setPermissionNeeded(false);
  };

  const later = () => {
    snooze();
    close();
  };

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

  // A tip waits while the update dialog is up: two layers never stack.
  useOverlayRegistration(visible);
  return (
    <Dialog
      open={visible}
      onOpenChange={(open) => {
        if (!open && !required) close();
      }}
    >
      <DialogContent className="gap-3">
        <View className="flex-row items-center gap-3">
          <View className="size-10 items-center justify-center rounded-full bg-primary/15">
            <Icon as={RefreshCw} className="text-primary" size={20} />
          </View>
          <DialogTitle className="flex-1 text-[20px] leading-[26px]">
            {title}
          </DialogTitle>
        </View>

        {body ? <DialogDescription>{body}</DialogDescription> : null}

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
                  {Math.round(progress * 100)}% downloaded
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
                  className="self-start rounded-lg bg-primary px-4 py-2"
                >
                  <Text className="text-[14px] font-semibold text-primary-foreground">
                    Allow installs
                  </Text>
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

        <View className="mt-1 flex-row items-center justify-end gap-3">
          {phase === "downloading" ? (
            <TouchableOpacity
              onPress={cancelDownload}
              className="rounded-lg border border-border px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-foreground">
                Cancel
              </Text>
            </TouchableOpacity>
          ) : null}

          {phase === "checking" ? (
            <TouchableOpacity
              onPress={close}
              className="rounded-lg border border-border px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-foreground">
                Close
              </Text>
            </TouchableOpacity>
          ) : null}

          {!required && (phase === "available" || phase === "ready") ? (
            <TouchableOpacity
              onPress={later}
              className="rounded-lg border border-border px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-foreground">
                Later
              </Text>
            </TouchableOpacity>
          ) : null}

          {phase === "available" || (phase === "ready" && error) ? (
            <TouchableOpacity
              onPress={() => void startDownload()}
              className="flex-row items-center gap-2 rounded-lg bg-primary px-4 py-2.5"
            >
              <Icon
                as={Download}
                size={16}
                className="text-primary-foreground"
              />
              <Text className="text-[15px] font-semibold text-primary-foreground">
                Download
              </Text>
            </TouchableOpacity>
          ) : null}

          {phase === "ready" && !error ? (
            <TouchableOpacity
              onPress={() =>
                void installUpdate(() => setPermissionNeeded(true))
              }
              className="rounded-lg bg-primary px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-primary-foreground">
                Install
              </Text>
            </TouchableOpacity>
          ) : null}

          {phase === "error" ? (
            <TouchableOpacity
              onPress={() => void checkForUpdates(true)}
              className="rounded-lg bg-primary px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-primary-foreground">
                Try again
              </Text>
            </TouchableOpacity>
          ) : null}

          {phase === "idle" ? (
            <TouchableOpacity
              onPress={close}
              className="rounded-lg bg-primary px-4 py-2.5"
            >
              <Text className="text-[15px] font-semibold text-primary-foreground">
                Close
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {!required && phase === "available" && manifest ? (
          <TouchableOpacity
            onPress={() => {
              skipVersion(manifest.versionCode);
              close();
            }}
            className="self-center py-1"
          >
            <Text className="text-[13px] leading-[18px] text-muted-foreground underline">
              Skip this version
            </Text>
          </TouchableOpacity>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default UpdateGate;
