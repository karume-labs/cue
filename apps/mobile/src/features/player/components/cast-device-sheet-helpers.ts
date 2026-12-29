export interface CastDeviceSheetProps {
  /** The TV that is playing now, so the list can mark it. */
  currentDeviceId?: string | null;
  /** The name of the TV that is playing now, for the Stop row. */
  currentDeviceName?: string | null;
  onSelectDevice: (deviceId: string) => void;
  onStopCast: () => void;
}
