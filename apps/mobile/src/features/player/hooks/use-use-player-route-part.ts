import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import type { QueueItem } from "@/features/player/hooks/player-route-types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { decodeParam } from "@/lib/route-params";
import { episodeLabel } from "@/services/torrents/structure";
import type { MediaType } from "@/types/movie";

export const usePlayerRoutePart = () => {
  const {
    type,
    id,
    mode,
    magnet,
    hash,
    downloadId,
    fileIndex,
    season,
    episode,
    queue,
    resume,
    startAt,
    url,
    name,
    fromReel,
  } = useLocalSearchParams<{
    type: string;
    id: string;
    mode?: string;
    magnet?: string;
    hash?: string;
    downloadId?: string;
    fileIndex?: string;
    season?: string;
    episode?: string;
    queue?: string;
    resume?: string;
    startAt?: string;
    /** A direct or server URL, used by the user's own sources. */
    url?: string;
    /** The name to show for a direct URL. */
    name?: string;
    /** Set when the player was opened from a reel, so it can toggle back. */
    fromReel?: string;
  }>();

  const mediaType: MediaType =
    (Array.isArray(type) ? type[0] : type) === "tv" ? "tv" : "movie";
  const tmdbId = Number(Array.isArray(id) ? id[0] : id);
  const mediaId = `${mediaType}:${tmdbId}`;
  const isLocal = mode === "local";
  // A link the user brought: their own file or their own server. It needs no
  // TMDB record, so the player does not wait for one.
  const isDirect = mode === "url";
  const directUrl = isDirect ? decodeParam(url) : undefined;
  const directTitle = isDirect ? (decodeParam(name) ?? "Video") : undefined;

  // Only the episode hint and the saved time for this route are needed. A
  // whole-store subscription re-rendered the player on every download tick.
  const localEpisodeSource = useAppStore((state) => {
    if (!isLocal || !downloadId) return "";
    const download = state.downloads[downloadId];
    if (!download) return "";
    const torrent = download.movie.torrents?.[0];
    return `${download.torrentFileName ?? ""}\u0001${episodeLabel(torrent) ?? ""}`;
  });

  // Multi-select "watch" sessions queue several episodes of a pack and
  // auto-advance when one ends. The route's queue param carries the episodes;
  // the active one (route params + queue position) drives the streamed file,
  // the progress key and the header label.
  const queueItems = useMemo<QueueItem[]>(() => {
    const raw = decodeParam(queue);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is QueueItem =>
          item != null &&
          typeof item === "object" &&
          typeof (item as QueueItem).fileIndex === "number",
      );
    } catch {
      return [];
    }
  }, [queue]);

  const [queueIndex, setQueueIndex] = useState(0);

  // In-player episode switching (streaming a pack): the switch target
  // overrides the route params so the source, progress key and header all
  // follow the newly selected episode without a fresh route.
  const [switchTarget, setSwitchTarget] = useState<{
    season: number;
    episode: number;
  } | null>(null);
  const [switchFileIndex, setSwitchFileIndex] = useState<number | undefined>(
    undefined,
  );
  return {
    mode,
    magnet,
    hash,
    downloadId,
    fileIndex,
    season,
    episode,
    resume,
    startAt,
    fromReel,
    mediaType,
    tmdbId,
    mediaId,
    isLocal,
    isDirect,
    directUrl,
    directTitle,
    localEpisodeSource,
    queueItems,
    queueIndex,
    setQueueIndex,
    switchTarget,
    setSwitchTarget,
    switchFileIndex,
    setSwitchFileIndex,
  };
};
