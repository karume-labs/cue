import ClipExporter from "../../../modules/clip-exporter";

// A still for a highlight or a clip. The native side tries several moments in
// the range and keeps the clearest one, so the card shows a picture of what the
// user marked, not a black frame or a fade.
//
// This is best effort: a torrent that is no longer reachable, or a source that
// cannot give frames, returns null and the card falls back to a plain badge.

export interface PickedFrame {
  uri: string;
  /** Seconds into the video where the still was taken. */
  atSeconds: number;
}

const hasSource = (uri: string | undefined | null): uri is string =>
  typeof uri === "string" && uri.length > 0;

export const pickFrame = async ({
  sourceUri,
  startSeconds,
  endSeconds,
  name,
}: {
  sourceUri?: string | null;
  startSeconds: number;
  endSeconds?: number | null;
  name: string;
}): Promise<PickedFrame | null> => {
  if (!hasSource(sourceUri)) return null;
  const start = Math.max(0, startSeconds);
  const end =
    endSeconds != null && endSeconds > start + 0.5 ? endSeconds : start + 5;
  try {
    const result = await ClipExporter.pickFrame(
      sourceUri,
      start * 1000,
      end * 1000,
      name,
    );
    console.info(
      `[frame] ${name} at ${Math.round(result.atMs / 1000)}s score ${result.score.toFixed(2)}`,
    );
    return { uri: `file://${result.uri}`, atSeconds: result.atMs / 1000 };
  } catch (error) {
    console.info(
      `[frame] none for ${name}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
};
