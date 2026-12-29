import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { ResumeTarget } from "@/components/core/movie-card-types";
import { makeMovie, makeTorrent } from "@/lib/test-fixtures";
import type { Movie } from "@/types/movie";

interface RouteRecord {
  pathname?: string;
  params?: Record<string, string>;
}

interface ResolveCall {
  movie: Movie;
  season: number;
  episode: number;
  quality?: string;
}

const routes: RouteRecord[] = [];
const resolved: ResolveCall[] = [];
const started: { movie: Movie; hash: string }[] = [];
const torrent = makeTorrent({ hash: "GOOD0000", magnet: "magnet:good" });

mock.module("@/lib/navigation", () => ({
  router: {
    push: (href: RouteRecord | string) => {
      routes.push(typeof href === "string" ? { pathname: href } : href);
    },
  },
}));

mock.module("@/features/media/mark-previous-prompt", () => ({
  requestEpisodePlay: (request: { onProceed: () => void }) => {
    request.onProceed();
  },
}));

mock.module("@/features/media/services/pack-files", () => ({
  fileBaseName: (path: string) => path.split("/").pop() || path,
  findFileForEpisode: () => undefined,
  probeTorrentFiles: async () => [],
}));

mock.module("@/features/media/services/pick-source/episode-source", () => ({
  resolveEpisodeSource: async (
    movie: Movie,
    season: number,
    episode: number,
    quality?: string,
  ) => {
    resolved.push({ movie, season, episode, quality });
    return { torrent };
  },
  resolveMovieSource: () => undefined,
  resolveEpisodeFileIndex: async () => undefined,
}));

mock.module("@/features/media/services/pick-source/source-pick-mode", () => ({
  shouldAutoPickSource: () => true,
}));

mock.module("@/services/downloads/download-manager", () => ({
  DownloadService: {
    startTorrentDownload: async (movie: Movie, source: { hash: string }) => {
      started.push({ movie, hash: source.hash });
    },
  },
}));

const { downloadFromCard, playShowFromCard } = await import(
  "@/components/core/movie-card-source-actions"
);

const show = makeMovie({ id: "tv:1396", mediaType: "tv", tmdbId: 1396 });

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const episodePickerRoute = (route: RouteRecord): boolean => {
  const path = route.pathname ?? "";
  return path.startsWith("/media/") && !path.endsWith("/sources");
};

describe("show card Play and Download", () => {
  beforeEach(() => {
    routes.length = 0;
    resolved.length = 0;
    started.length = 0;
  });

  test("Play resumes the episode in the card resume target", async () => {
    const resumeTarget: ResumeTarget = { season: 3, episode: 7 };

    await playShowFromCard({
      movie: show,
      preferredQuality: "1080p",
      resumeTarget,
    });

    expect(resolved).toEqual([
      { movie: show, season: 3, episode: 7, quality: "1080p" },
    ]);
    expect(routes).toHaveLength(1);
    expect(routes[0]?.pathname).toBe("/player/[type]/[id]");
    expect(routes[0]?.params?.season).toBe("3");
    expect(routes[0]?.params?.episode).toBe("7");
    expect(routes[0]?.params?.resume).toBe("1");
    expect(routes.some(episodePickerRoute)).toBe(false);
  });

  test("Download resumes the episode in the card resume target", async () => {
    downloadFromCard({
      movie: show,
      preferredQuality: "1080p",
      resumeTarget: { season: 3, episode: 7 },
    });
    await flush();

    expect(resolved).toEqual([
      { movie: show, season: 3, episode: 7, quality: "1080p" },
    ]);
    expect(started).toEqual([{ movie: show, hash: torrent.hash }]);
    expect(routes).toEqual([]);
  });

  test("Play on a new show starts S1E1 without a picker", async () => {
    await playShowFromCard({ movie: show, preferredQuality: "720p" });

    expect(resolved).toEqual([
      { movie: show, season: 1, episode: 1, quality: "720p" },
    ]);
    expect(routes[0]?.params?.season).toBe("1");
    expect(routes[0]?.params?.episode).toBe("1");
    expect(routes[0]?.params?.resume).toBeUndefined();
    expect(routes.some(episodePickerRoute)).toBe(false);
  });

  test("Download on a new show starts S1E1 without a picker", async () => {
    downloadFromCard({ movie: show, preferredQuality: "720p" });
    await flush();

    expect(resolved).toEqual([
      { movie: show, season: 1, episode: 1, quality: "720p" },
    ]);
    expect(started).toEqual([{ movie: show, hash: torrent.hash }]);
    expect(routes).toEqual([]);
  });
});
