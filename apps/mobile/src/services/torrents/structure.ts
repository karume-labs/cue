import { displayNameFromMagnet, pad2 } from "@/services/torrents/parsing";
import { EPISODE_RE, parseTvName } from "@/services/torrents/structure-helpers";
import type { Movie, MovieTorrent, TorrentKind } from "@/types/movie";

export const structureTorrents = (
  torrents: MovieTorrent[],
  movie: Movie,
): MovieTorrent[] => {
  return torrents.map((torrent) => {
    if (movie.mediaType === "movie") {
      return {
        ...torrent,
        kind: "movie" as TorrentKind,
        label: torrent.quality || "Movie",
      };
    }

    const meta = parseTvName(
      displayNameFromMagnet(torrent.magnet, movie.title),
    );

    return {
      ...torrent,
      kind: meta.kind,
      season: meta.season,
      episode: meta.episode,
      episodeEnd: meta.episodeEnd,
      label: meta.label,
    };
  });
};

export const episodeLabel = (torrent?: MovieTorrent): string | undefined => {
  if (!torrent) return undefined;
  if (
    torrent.kind === "episode" &&
    torrent.season != null &&
    torrent.episode != null
  ) {
    const range =
      torrent.episodeEnd != null ? `-E${pad2(torrent.episodeEnd)}` : "";
    return `S${pad2(torrent.season)}E${pad2(torrent.episode)}${range}`;
  }
  return torrent.label;
};

// Extracts an episode reference from a file name or path (e.g. the individual
// files inside a season pack). Returns null when no SxxExx token is present.
export const parseEpisodeFromName = (
  name: string,
): { season?: number; episode: number } | null => {
  const episode = name.match(EPISODE_RE);
  if (!episode) return null;
  return {
    season: Number(episode[1]),
    episode: Number(episode[2]),
  };
};
