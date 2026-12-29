import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import {
  exportClip,
  exportPhoto,
  type PhotoSubtitleOptions,
} from "@/services/clips/clip-service";
import { pickFrame } from "@/services/media/frame-picker";
import { useClipsStore } from "@/stores/clips-store";

type FrameSource = Parameters<typeof pickFrame>[0]["sourceUri"];

interface AddClipArgs {
  route: PlayerRoute;
  title: string;
  note: string;
  startSeconds: number;
  endSeconds: number;
  exported?: boolean;
  kind?: "video" | "photo";
}

export const addPlayerClip = ({
  route,
  title,
  note,
  startSeconds,
  endSeconds,
  exported,
  kind,
}: AddClipArgs) =>
  useClipsStore.getState().addClip({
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

export const attachClipFrame = async (
  id: string,
  sourceUri: FrameSource,
  startSeconds: number,
  endSeconds: number | null,
) => {
  const frame = await pickFrame({
    sourceUri,
    startSeconds,
    endSeconds,
    name: `clip-${id}`,
  });
  if (!frame) return;
  useClipsStore.getState().setFrame(id, frame.uri, frame.atSeconds);
};

export const cutPlayerClip = (
  sourceUri: string,
  startSeconds: number,
  endSeconds: number,
  title: string,
) => exportClip({ sourceUri, startSeconds, endSeconds, title });

export const savePlayerPhotoFile = async (
  sourceUri: string,
  timeSeconds: number,
  title: string,
  options: PhotoSubtitleOptions,
) => exportPhoto({ sourceUri, timeSeconds, title, options });
