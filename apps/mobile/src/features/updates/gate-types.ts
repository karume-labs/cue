import type { LucideIcon } from "lucide-react-native";

export interface ForceUpdateGateProps {
  /** Never draw the block over the branded splash. */
  splashDone: boolean;
}

export interface GateAction {
  label: string;
  primary?: boolean;
  destructive?: boolean;
  icon?: LucideIcon;
  onPress: () => void;
}

// The branded splash has finished, so a sheet may now open over the app.
export interface UpdateGateProps {
  splashDone: boolean;
}
