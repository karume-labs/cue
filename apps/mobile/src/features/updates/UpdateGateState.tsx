import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback } from "react";
import type { UpdateGateProps } from "@/features/updates/gate-types";
import { currentVersion } from "@/features/updates/manifest";
import { sizeLabel } from "@/features/updates/service";
import { snooze } from "@/features/updates/store";
import { useUpdateGateStatePart } from "@/features/updates/use-update-gate-state-part";
import { useOverlayRegistration } from "@/lib/overlay-gate";

// The whole update life cycle in one sheet: it opens when a newer build
// exists, shows the size before spending mobile data, draws the download, then
// hands the file to the Android installer. "Later" hides it for a day. A
// download keeps running in the background, and the sheet opens again when the
// file is ready.
export type { UpdateGateProps } from "@/features/updates/gate-types";

export const UpdateGateState = (props: UpdateGateProps) => {
  const useUpdateGateStatePartResult = useUpdateGateStatePart(props);
  const { colors, sheetBottom, snapPoints } = useUpdateGateStatePartResult;
  const { sheetRef, phase, manifest } = useUpdateGateStatePartResult;
  const { progress, speed, error } = useUpdateGateStatePartResult;
  const { required, visible, remoteSize } = useUpdateGateStatePartResult;
  const { permissionNeeded, setPermissionNeeded, blocked } =
    useUpdateGateStatePartResult;
  const { isPresented, close } = useUpdateGateStatePartResult;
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
  return {
    blocked,
    body,
    buttonClass,
    close,
    colors,
    error,
    filledClass,
    filledLabelClass,
    isPresented,
    labelClass,
    later,
    manifest,
    outlineClass,
    permissionNeeded,
    phase,
    progress,
    remoteSize,
    renderBackdrop,
    required,
    setPermissionNeeded,
    sheetBottom,
    sheetRef,
    sizeLine,
    snapPoints,
    speed,
    title,
  };
};

export const useUpdateGateState = UpdateGateState;
