import { useEffect, useMemo, useRef, useState } from "react";
import type { TextTrack } from "react-native-video";
import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import type {
  SubtitleSessionOptions,
  SubtitleStatus,
} from "@/features/player/hooks/subtitle-session-options";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { SubtitleCue } from "@/lib/subtitles";
import type { AutoSubtitle } from "@/services/subtitles/auto-fetch";

export const useSubtitleSessionPart = (options: SubtitleSessionOptions) => {
  const {
    isLocal,
    downloadId,
    imdbId,
    tmdbId,
    mediaType,
    season,
    episode,
    ended,
    setIsPlaying,
    interactControls,
  } = options;
  const subtitlePrefs = useAppStore((state) => state.settings.subtitlePrefs);
  const updateSubtitlePrefs = useAppStore((state) => state.updateSubtitlePrefs);
  const externalSubtitleUri = useAppStore((state) =>
    isLocal && downloadId
      ? state.downloads[downloadId]?.localSubtitlePath
      : undefined,
  );
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const [embeddedTracks, setEmbeddedTracks] = useState<TextTrack[]>([]);
  const [selectedSubtitleTrack, setSelectedSubtitleTrack] =
    useState<string>("off");
  const [autoSubtitle, setAutoSubtitle] = useState<AutoSubtitle | null>(null);
  const [subtitleStatus, setSubtitleStatus] = useState<SubtitleStatus>("idle");
  // True once the user picks a track by hand; after that the automatic
  // choices must not take the choice away.
  const userPickedRef = useRef(false);
  // The downloaded sidecar wins; otherwise use the auto-fetched file.
  const activeSubtitleUri = externalSubtitleUri ?? autoSubtitle?.uri;

  const subtitleTracks = useMemo<SubtitleTrackOption[]>(() => {
    const tracks: SubtitleTrackOption[] = [{ id: "off", label: "Off" }];
    if (activeSubtitleUri) {
      tracks.push({
        id: "external",
        label: externalSubtitleUri
          ? "External file"
          : `Auto · ${autoSubtitle?.provider ?? "OpenSubtitles"}`,
        detail:
          subtitleCues.length > 0
            ? `${subtitleCues.length} cues · ${autoSubtitle?.language ?? ""}`.trim()
            : externalSubtitleUri
              ? "Sidecar subtitle from download"
              : "Fetched when playback started",
      });
    }
    embeddedTracks.forEach((track, index) => {
      tracks.push({
        id: `embedded:${index}`,
        label: track.title || track.language || `Embedded track ${index + 1}`,
        detail: track.language ? `Embedded · ${track.language}` : "Embedded",
      });
    });
    return tracks;
  }, [
    activeSubtitleUri,
    externalSubtitleUri,
    autoSubtitle,
    subtitleCues.length,
    embeddedTracks,
  ]);

  // A new title or episode starts again: the old cues and track do not carry
  // over, and the automatic choices are allowed to run once more.
  const titleKey = `${imdbId ?? ""}:${tmdbId ?? ""}:${mediaType ?? ""}:${season ?? ""}:${episode ?? ""}`;
  useEffect(() => {
    if (!titleKey) return;
    userPickedRef.current = false;
    setSelectedSubtitleTrack("off");
    setAutoSubtitle(null);
    setSubtitleCues([]);
  }, [titleKey]);

  // Load the external subtitle file and use it as the default track unless
  // the user chose something else by hand. This runs on the first play too,
  // so a freshly fetched subtitle shows without leaving and coming back.
  return {
    imdbId,
    tmdbId,
    mediaType,
    season,
    episode,
    ended,
    setIsPlaying,
    interactControls,
    subtitlePrefs,
    updateSubtitlePrefs,
    externalSubtitleUri,
    subtitleCues,
    setSubtitleCues,
    embeddedTracks,
    setEmbeddedTracks,
    selectedSubtitleTrack,
    setSelectedSubtitleTrack,
    autoSubtitle,
    setAutoSubtitle,
    subtitleStatus,
    setSubtitleStatus,
    userPickedRef,
    activeSubtitleUri,
    subtitleTracks,
  };
};
