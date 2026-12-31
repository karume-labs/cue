import { requireNativeModule } from "expo-modules-core";

interface MomentExporterInterface {
  export(
    sourceUri: string,
    startMs: number,
    endMs: number,
    outputName: string,
    headers?: Record<string, string>,
    /** Destination folder, e.g. <Cue>/moments. Falls back to app storage. */
    outputDir?: string,
  ): Promise<string>;
  /** Saves one frame as a photo with logos and chosen subtitle lines drawn on it. */
  exportPhoto(
    sourceUri: string,
    timeMs: number,
    outputName: string,
    optionsJson?: string,
    headers?: Record<string, string>,
    /** Destination folder, e.g. <Cue>/photos. Falls back to app storage. */
    outputDir?: string,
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
  /** One small still at a single moment, for the seek bar preview. */
  frameAt(
    sourceUri: string,
    timeMs: number,
    outputName: string,
    headers?: Record<string, string>,
  ): Promise<{ uri: string; atMs: number }>;
}

export default requireNativeModule<MomentExporterInterface>("MomentExporter");
