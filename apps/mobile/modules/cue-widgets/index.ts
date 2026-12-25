import { requireNativeModule } from "expo-modules-core";

interface CueWidgetsInterface {
  /** Writes the widget snapshot and redraws every placed widget. */
  update(snapshot: string): Promise<void>;
  /** True when the launcher supports placing widgets. */
  isSupported(): boolean;
}

export default requireNativeModule<CueWidgetsInterface>("CueWidgets");
