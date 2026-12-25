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
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useThemeColors } from "@/lib/useThemeColors";
import { StreamService } from "@/services/StreamService";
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

interface GateAction {
  label: string;
  primary?: boolean;
  icon?: typeof Download;
  onPress: () => void;
}

// Full-screen block for builds that are more than 3 releases behind. The
// screen can not be dismissed: there is no Later, no Skip and no back action.
// The block survives an offline restart, and the download/install lifecycle
// stays on this screen until the new APK is installed. The message reads from
// the top and the buttons stay pinned to the bottom, with the main action on
// the right and both buttons the same size.
const ForceUpdateGate: React.FC<ForceUpdateGateProps> = ({ splashDone }) => {
  const colors = useThemeColors();
  const hardBlocked = useUpdatesStore((s) => s.hardBlocked);
  // Latched at launch: a hard block found later waits for the next app start,
  // so the user is never taken off a screen they are already using.
  const launchBlocked = useUpdatesStore((s) => s.launchBlocked);
  const manifest = useUpdatesStore((s) => s.manifest);
  const phase = useUpdatesStore((s) => s.phase);
  const progress = useUpdatesStore((s) => s.progress);
  const speed = useUpdatesStore((s) => s.speed);
  const error = useUpdatesStore((s) => s.error);
  const remoteSize = useUpdatesStore((s) => s.remoteSize);
  const apkKey = useUpdatesStore((s) => s.apkKey);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const show = launchBlocked && hardBlocked && splashDone;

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

  // The main action always sits on the right; any second action sits on the
  // left and takes the same width.
  const secondary: GateAction | null =
    phase === "available" && canInstall
      ? {
          label: "Check for updates",
          onPress: () => void checkForUpdates(true),
        }
      : phase === "downloading"
        ? { label: "Cancel download", onPress: cancelDownload }
        : null;

  const primary: GateAction | null =
    phase === "available" && canInstall
      ? {
          label: error ? "Try download again" : "Update now",
          primary: true,
          icon: Download,
          onPress: () => void startDownload(),
        }
      : phase === "available" && !canInstall
        ? {
            label: "Check again",
            primary: true,
            onPress: () => void checkForUpdates(true),
          }
        : phase === "downloading"
          ? null
          : phase === "ready"
            ? {
                label: "Install update",
                primary: true,
                onPress: () =>
                  void installUpdate(() => setPermissionNeeded(true)),
              }
            : phase === "checking"
              ? {
                  label: "Check again",
                  primary: true,
                  onPress: () => void checkForUpdates(true),
                }
              : {
                  label: error ? "Try again" : "Check for updates",
                  primary: true,
                  icon: RefreshCw,
                  onPress: () => void checkForUpdates(true),
                };

  const renderAction = (action: GateAction) => (
    <TouchableOpacity
      key={action.label}
      onPress={action.onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      className={`min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-md px-4 py-3 ${
        action.primary ? "bg-primary" : "border border-border bg-card"
      }`}
    >
      {action.icon ? (
        <Icon
          as={action.icon}
          size={16}
          className={
            action.primary ? "text-primary-foreground" : "text-foreground"
          }
        />
      ) : null}
      <Text
        className={`text-[15px] leading-[22px] font-semibold ${
          action.primary ? "text-primary-foreground" : "text-foreground"
        }`}
      >
        {action.label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={show}
      // No fade: the home screen behind must never show for a frame before the
      // gate covers it.
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <SafeAreaView
        edges={["top", "bottom"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-6 flex-row items-center gap-3">
            <View className="size-12 items-center justify-center rounded-md bg-primary/15">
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
          <Text className="mb-6 text-[14px] leading-[20px] text-muted-foreground">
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
            <View className="gap-3 mb-6">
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
            <MediaProgress
              className="mb-6"
              progress={progress}
              state="downloading"
              speed={speed}
              totalBytes={remoteSize}
              note="Keep Cue open until the download finishes"
            />
          ) : null}

          {error ? (
            <Text className="mb-4 text-[14px] leading-[20px] text-destructive">
              {error}
            </Text>
          ) : null}

          {permissionNeeded ? (
            <View className="rounded-md border border-border/60 bg-muted/50 p-3 mb-4">
              <Text className="text-[14px] leading-[20px] text-foreground">
                App installs are off. Turn them on in Settings or in onboarding,
                then tap Install update again.
              </Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Pinned action bar: equal-width buttons, main action on the right. */}
        {(secondary || primary) && (
          <View className="flex-row gap-3 border-t border-border/40 px-6 pb-4 pt-3">
            {secondary ? renderAction(secondary) : null}
            {primary ? renderAction(primary) : null}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

export default ForceUpdateGate;
