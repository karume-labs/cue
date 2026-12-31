import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import { pickFrame } from "@/services/media/frame-picker";
import {
  exportMoment,
  exportPhoto,
  type PhotoSubtitleOptions,
} from "@/services/moments/moment-service";
import { useMomentsStore } from "@/stores/moments-store";

type FrameSource = Parameters<typeof pickFrame>[0]["sourceUri"];

interface AddMomentArgs {
  route: PlayerRoute;
  title: string;
  note: string;
  startSeconds: number;
  endSeconds: number;
  exported?: boolean;
  kind?: "video" | "photo";
}

export const addPlayerMoment = ({
  route,
  title,
  note,
  startSeconds,
  endSeconds,
  exported,
  kind,
}: AddMomentArgs) =>
  useMomentsStore.getState().addMoment({
    mediaId: route.mediaId,
    mediaType: route.mediaType,
    tmdbId: route.tmdbId,
    title,
    season: route.activeSeason,
    episode: route.activeEpisodeNum,
    startSeconds,
    endSeconds,
    path: "",
    ...(exported ? { exported: true } : {}),
    ...(kind ? { kind } : {}),
    note: note.trim() || undefined,
    mode: route.mode,
    magnet: route.magnet,
    hash: route.hash,
    downloadId: route.downloadId,
    fileIndex: route.activeFileIndex,
  });

export const attachMomentFrame = async (
  id: string,
  sourceUri: FrameSource,
  startSeconds: number,
  endSeconds: number | null,
) => {
  const frame = await pickFrame({
    sourceUri,
    startSeconds,
    endSeconds,
    name: `moment-${id}`,
  });
  if (!frame) return;
  useMomentsStore.getState().setFrame(id, frame.uri, frame.atSeconds);
};

export const cutPlayerMoment = (
  sourceUri: string,
  startSeconds: number,
  endSeconds: number,
  title: string,
) => exportMoment({ sourceUri, startSeconds, endSeconds, title });

export const savePlayerPhotoFile = async (
  sourceUri: string,
  timeSeconds: number,
  title: string,
  options: PhotoSubtitleOptions,
) => exportPhoto({ sourceUri, timeSeconds, title, options });
