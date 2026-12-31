import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import { usePlayerLiveActivity } from "@/features/player/hooks/use-player-live-activity";

interface PresentationArgs {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
}

export const usePlayerPresentation = ({ core, engines }: PresentationArgs) => {
  const { route, media, state } = core;
  const { subs } = engines;

  const activeEpisodeName =
    route.mediaType === "tv" && route.activeEpisodeNum != null
      ? media.seasonEpisodes?.find(
          (ep) => ep.episodeNumber === route.activeEpisodeNum,
        )?.name
      : undefined;
  const title = route.isDirect
    ? (route.directTitle ?? "Video")
    : route.episodeSubtitle
      ? `${media.movie?.title ?? ""} · ${route.episodeSubtitle}${
          activeEpisodeName ? ` · ${activeEpisodeName}` : ""
        }`
      : (media.movie?.title ?? "");
  const metaTitle = route.directTitle ?? media.movie?.title ?? "Cue";
  const artist = route.episodeSubtitle
    ? `${route.episodeSubtitle}${activeEpisodeName ? ` · ${activeEpisodeName}` : ""}`
    : "Cue";
  const momentTitle = media.movie?.title ?? title;

  usePlayerLiveActivity({
    title,
    episodeSubtitle: route.episodeSubtitle,
    state,
  });

  // Styling for the native-rendered embedded subtitle tracks. color and
  // backgroundColor are applied via a local patch to react-native-video's
  // Android subtitleStyle prop (see patches/react-native-video@6.19.2.patch).
  const subtitleStyle = {
    fontSize: subs.subtitlePrefs.fontSize,
    color: subs.subtitlePrefs.color,
    backgroundColor: `#${Math.round(subs.subtitlePrefs.backgroundOpacity * 255)
      .toString(16)
      .padStart(2, "0")}000000`,
  };

  return { title, metaTitle, artist, momentTitle, subtitleStyle };
};
