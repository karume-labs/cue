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
  /** One clear still from a range: the uri, the moment it was taken and its score. */
  pickFrame(
    sourceUri: string,
    startMs: number,
    endMs: number,
    outputName: string,
    headers?: Record<string, string>,
  ): Promise<{ uri: string; atMs: number; score: number }>;
}

export default requireNativeModule<ClipExporterInterface>("ClipExporter");
