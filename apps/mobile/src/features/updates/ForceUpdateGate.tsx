import { Download, RefreshCw, ShieldAlert } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  BackHandler,
  Modal,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { APP_PACKAGE } from "@/lib/constants";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useThemeColors } from "@/lib/useThemeColors";
import { StreamService } from "@/services/StreamService";
import { openInstallSettings } from "./installer";
import { currentVersion, versionsBehind } from "./manifest";
import {
  cancelDownload,
  checkForUpdates,
  installUpdate,
  sizeLabel,
  startDownload,
} from "./service";
import { useUpdatesStore } from "./store";

interface ForceUpdateGateProps {
  /** Never draw the block over the branded splash. */
  splashDone: boolean;
}

// Full-screen block for builds that are more than 3 releases behind. The
// screen can not be dismissed: there is no Later, no Skip and no back action.
// The block survives an offline restart, and the download/install lifecycle
// stays on this screen until the new APK is installed.
const ForceUpdateGate: React.FC<ForceUpdateGateProps> = ({ splashDone }) => {
  const colors = useThemeColors();
  const hardBlocked = useUpdatesStore((s) => s.hardBlocked);
  const manifest = useUpdatesStore((s) => s.manifest);
  const phase = useUpdatesStore((s) => s.phase);
  const progress = useUpdatesStore((s) => s.progress);
  const error = useUpdatesStore((s) => s.error);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const apkKey = useUpdatesStore((s) => s.apkKey);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const show = hardBlocked && splashDone;

  // Hardware back must not leave the block or reveal the app under it.
  useEffect(() => {
    if (!show) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => true,
    );
    return () => subscription.remove();
  }, [show]);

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
  const behind = manifest ? versionsBehind(manifest, current) : 0;
  const sizeLine =
    manifest && phase !== "idle" && phase !== "checking"
      ? `${sizeLabel(remoteSize)} download · mobile data may cost you`
      : null;
  const canInstall = Boolean(apkKey && manifest);

  const buttonClass =
    "min-h-11 items-center justify-center rounded-lg px-4 py-2.5";
  const outlineButton = `${buttonClass} border border-border`;
  const filledButton = `${buttonClass} bg-primary flex-row gap-2`;
  const labelClass = "text-[15px] leading-[22px] font-semibold text-foreground";
  const filledLabelClass =
    "text-[15px] leading-[22px] font-semibold text-primary-foreground";

  return (
    <Modal
      visible={show}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <SafeAreaView
        edges={["top", "bottom"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingVertical: 32,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-4 flex-row items-center gap-3">
            <View className="size-12 items-center justify-center rounded-full bg-primary/15">
              <Icon as={ShieldAlert} size={24} className="text-primary" />
            </View>
            <View className="flex-1">
              <Text className="text-[24px] leading-[30px] font-bold text-foreground">
                Update required
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                Cue must be updated before you can use it.
              </Text>
            </View>
          </View>

          <Text className="mb-3 text-[15px] leading-[22px] text-foreground">
            {manifest
              ? `You are on build ${current.versionCode}. It is ${behind} updates behind the newest build (${manifest.versionCode}).`
              : "This version of Cue is too old to use. Connect to the internet and update to continue."}
          </Text>
          <Text className="mb-4 text-[14px] leading-[20px] text-muted-foreground">
            Your library, downloads, watch history, and settings stay safe.
            After the update, Cue opens with everything in place.
          </Text>

          {phase === "checking" ? (
            <View className="flex-row items-center gap-2 mb-4">
              <Icon as={RefreshCw} size={16} className="text-primary" />
              <Text className="text-[14px] leading-[20px] text-muted-foreground">
                Checking for the newest update…
              </Text>
            </View>
          ) : null}

          {manifest && phase !== "idle" && phase !== "checking" ? (
            <View className="gap-3 mb-4">
              {manifest.notes?.length ? (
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
              {sizeLine ? (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {sizeLine}
                </Text>
              ) : null}
            </View>
          ) : null}

          {phase === "downloading" ? (
            <View className="gap-2 mb-4">
              <View className="h-2 overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </View>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {Math.round(progress * 100)}% downloaded · keep Cue open until
                the download finishes
              </Text>
            </View>
          ) : null}

          {error ? (
            <Text className="mb-4 text-[14px] leading-[20px] text-destructive">
              {error}
            </Text>
          ) : null}

          {permissionNeeded ? (
            <View className="gap-2 rounded-lg bg-muted/50 p-3 mb-4">
              <Text className="text-[14px] leading-[20px] text-foreground">
                Android needs your permission before Cue can install the update.
              </Text>
              <TouchableOpacity
                onPress={() => void openInstallSettings(APP_PACKAGE)}
                className={`self-start ${filledButton}`}
              >
                <Text className={filledLabelClass}>Allow installs</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View className="mt-2 flex-row flex-wrap items-center gap-3">
            {phase === "available" && canInstall ? (
              <TouchableOpacity
                onPress={() => void startDownload()}
                className={filledButton}
              >
                <Icon
                  as={Download}
                  size={16}
                  className="text-primary-foreground"
                />
                <Text className={filledLabelClass}>
                  {error ? "Try download again" : "Update now"}
                </Text>
              </TouchableOpacity>
            ) : null}

            {phase === "downloading" ? (
              <TouchableOpacity
                onPress={cancelDownload}
                className={outlineButton}
              >
                <Text className={labelClass}>Cancel download</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "ready" ? (
              <TouchableOpacity
                onPress={() =>
                  void installUpdate(() => setPermissionNeeded(true))
                }
                className={filledButton}
              >
                <Text className={filledLabelClass}>Install update</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "checking" ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={outlineButton}
              >
                <Text className={labelClass}>Check again</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "available" && !canInstall ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={filledButton}
              >
                <Text className={filledLabelClass}>Check again</Text>
              </TouchableOpacity>
            ) : null}

            {phase === "error" || phase === "idle" ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={filledButton}
              >
                <Icon
                  as={RefreshCw}
                  size={16}
                  className="text-primary-foreground"
                />
                <Text className={filledLabelClass}>
                  {error ? "Try again" : "Check for updates"}
                </Text>
              </TouchableOpacity>
            ) : null}

            {phase === "available" ? (
              <TouchableOpacity
                onPress={() => void checkForUpdates(true)}
                className={outlineButton}
              >
                <Text className={labelClass}>Check for updates</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

export default ForceUpdateGate;
