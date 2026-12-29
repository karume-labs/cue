import { Download, RefreshCw } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type {
  ForceUpdateGateProps,
  GateAction,
} from "@/features/updates/gate-types";
import {
  checkForUpdates,
  installUpdate,
  startDownload,
} from "@/features/updates/service";
import { useForceUpdateGateStatePart } from "@/features/updates/use-force-update-gate-state-part";

export type {
  ForceUpdateGateProps,
  GateAction,
} from "@/features/updates/gate-types";

export const ForceUpdateGateState = (props: ForceUpdateGateProps) => {
  const useForceUpdateGateStatePartResult = useForceUpdateGateStatePart(props);
  const { colors, manifest, phase } = useForceUpdateGateStatePartResult;
  const { progress, speed, error } = useForceUpdateGateStatePartResult;
  const { remoteSize, permissionNeeded, setPermissionNeeded } =
    useForceUpdateGateStatePartResult;
  const { show, forced, skippable } = useForceUpdateGateStatePartResult;
  const { current, behindText, sizeLine } = useForceUpdateGateStatePartResult;
  const { canInstall, secondary } = useForceUpdateGateStatePartResult;
  const primary: GateAction | null =
    phase === "available" && canInstall
      ? {
          label: error ? "Try download again" : "Update now",
          primary: true,
          icon: Download,
          onPress: () => void startDownload(),
        }
      : phase === "available"
        ? {
            label: "Check again",
            primary: true,
            onPress: () => void checkForUpdates(true),
          }
        : phase === "ready"
          ? {
              label: "Install update",
              primary: true,
              onPress: () =>
                void installUpdate(() => setPermissionNeeded(true)),
            }
          : phase === "checking" || phase === "downloading"
            ? null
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
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-md px-4 py-3 ${
        action.primary
          ? "flex-[1.5] bg-primary"
          : action.destructive
            ? "flex-1 border border-primary/20 bg-primary/20"
            : "flex-1 border border-border bg-card"
      }`}
    >
      <Text
        className={`text-[15px] leading-[22px] font-semibold ${
          action.primary
            ? "text-primary-foreground"
            : action.destructive
              ? "text-primary"
              : "text-foreground"
        }`}
      >
        {action.label}
      </Text>
      {action.icon ? (
        <Icon
          as={action.icon}
          size={16}
          className={
            action.primary
              ? "text-primary-foreground"
              : action.destructive
                ? "text-primary"
                : "text-foreground"
          }
        />
      ) : null}
    </TouchableOpacity>
  );
  return {
    behindText,
    colors,
    current,
    error,
    forced,
    manifest,
    permissionNeeded,
    phase,
    primary,
    progress,
    remoteSize,
    renderAction,
    secondary,
    show,
    sizeLine,
    skippable,
    speed,
  };
};

export const useForceUpdateGateState = ForceUpdateGateState;
