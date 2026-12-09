import { requireNativeModule } from "expo-modules-core";

interface ClipExporterInterface {
  export(
    sourceUri: string,
    startMs: number,
    endMs: number,
    outputName: string,
    headers?: Record<string, string>,
  ): Promise<string>;
  isAvailable(): boolean;
}

export default requireNativeModule<ClipExporterInterface>("ClipExporter");
