import { useEffect, useMemo, useRef, useState } from "react";
import {
  type SelectedTrack,
  SelectedTrackType,
  type TextTrack,
} from "react-native-video";
import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { loadSubtitleCues, type SubtitleCue } from "@/lib/subtitles";
import {
  type AutoSubtitle,
  autoFetchSubtitle,
} from "@/services/subtitles/autoFetch";
import type { MediaType } from "@/types/movie";
import type { PlaybackState } from "./usePlaybackState";

export type SubtitleStatus = "idle" | "loading" | "found" | "none";

interface SubtitleSessionOptions {
  isLocal: boolean;
  downloadId?: string;
  /** Used to auto-fetch a subtitle (E2). */
  imdbId?: string;
  /** Used to look up the IMDb id when the record has none. */
  tmdbId?: number;
  mediaType?: MediaType;
  season?: number;
  episode?: number;
  ended: boolean;
  setIsPlaying: PlaybackState["setIsPlaying"];
  interactControls: () => void;
}

// Subtitle state for the player: embedded tracks surface via onLoad, an
// external .srt/.vtt next to a downloaded video is parsed and rendered through
// SubtitleOverlay (works on every platform). Cast track selection is synced by
// the screen, which owns the cast client.
export const useSubtitleSession = (options: SubtitleSessionOptions) => {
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
  useEffect(() => {
    let cancelled = false;
    if (!activeSubtitleUri) {
      setSubtitleCues([]);
      return;
    }
    loadSubtitleCues(activeSubtitleUri).then((cues) => {
      if (cancelled) return;
      setSubtitleCues(cues);
      if (cues.length > 0 && !userPickedRef.current) {
        setSelectedSubtitleTrack("external");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeSubtitleUri]);

  // Fetch a subtitle for the stream in the device language. On failure the
  // sheet says so and the user can still pick a track manually.
  useEffect(() => {
    let cancelled = false;
    // A local file without a sidecar still gets a subtitle: the id is looked
    // up from TMDB when the saved record has none.
    if (externalSubtitleUri || (!imdbId && !tmdbId) || !subtitlePrefs.enabled) {
      setSubtitleStatus("idle");
      return;
    }
    setSubtitleStatus("loading");
    const locale =
      Intl.DateTimeFormat().resolvedOptions().locale?.slice(0, 2) || "en";
    autoFetchSubtitle({
      imdbId,
      tmdbId,
      type: mediaType ?? "movie",
      season,
      episode,
      language: locale,
    })
      .then((found) => {
        if (cancelled) return;
        setAutoSubtitle(found);
        setSubtitleStatus(found ? "found" : "none");
      })
      .catch(() => {
        if (!cancelled) setSubtitleStatus("none");
      });
    return () => {
      cancelled = true;
    };
  }, [
    externalSubtitleUri,
    imdbId,
    tmdbId,
    mediaType,
    season,
    episode,
    subtitlePrefs.enabled,
  ]);

  // Auto-select English embedded track when tracks load and nothing is
  // selected yet (or user is still on "off").
  useEffect(() => {
    if (embeddedTracks.length === 0) return;
    if (subtitleCues.length > 0 || userPickedRef.current) return;
    if (selectedSubtitleTrack !== "off" && selectedSubtitleTrack !== "") return;
    const englishIndex = embeddedTracks.findIndex((t) => {
      const lang = (t.language ?? "").toLowerCase();
      return lang === "en" || lang === "eng" || lang.startsWith("en");
    });
    if (englishIndex >= 0) {
      setSelectedSubtitleTrack(`embedded:${englishIndex}`);
    }
  }, [embeddedTracks, selectedSubtitleTrack, subtitleCues.length]);

  const handleSelectSubtitleTrack = (id: string) => {
    userPickedRef.current = true;
    setSelectedSubtitleTrack(id);
    if (ended) return;
    setIsPlaying(true);
    interactControls();
  };

  const videoTextTrack: SelectedTrack =
    subtitlePrefs.enabled && selectedSubtitleTrack.startsWith("embedded")
      ? {
          type: SelectedTrackType.INDEX,
          value:
            embeddedTracks[Number(selectedSubtitleTrack.split(":")[1])]
              ?.index ?? 0,
        }
      : { type: SelectedTrackType.DISABLED };

  return {
    subtitlePrefs,
    updateSubtitlePrefs,
    subtitleTracks,
    selectedSubtitleTrack,
    setSelectedSubtitleTrack,
    handleSelectSubtitleTrack,
    videoTextTrack,
    subtitleCues,
    embeddedTracks,
    setEmbeddedTracks,
    subtitleStatus,
    autoSubtitle,
  };
};
