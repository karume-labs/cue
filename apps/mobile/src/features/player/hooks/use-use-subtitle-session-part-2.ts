import { useEffect } from "react";
import type { SubtitleSessionOptions } from "@/features/player/hooks/subtitle-session-options";
import { useSubtitleSessionPart } from "@/features/player/hooks/use-use-subtitle-session-part";
import { loadSubtitleCues } from "@/lib/subtitles";
import { autoFetchSubtitle } from "@/services/subtitles/auto-fetch";

export const useSubtitleSessionPart2 = (options: SubtitleSessionOptions) => {
  const useSubtitleSessionPartResult = useSubtitleSessionPart(options);
  const { imdbId, tmdbId, mediaType } = useSubtitleSessionPartResult;
  const { season, episode, ended } = useSubtitleSessionPartResult;
  const { setIsPlaying, interactControls, subtitlePrefs } =
    useSubtitleSessionPartResult;
  const { updateSubtitlePrefs, externalSubtitleUri, subtitleCues } =
    useSubtitleSessionPartResult;
  const { setSubtitleCues, embeddedTracks, setEmbeddedTracks } =
    useSubtitleSessionPartResult;
  const { selectedSubtitleTrack, setSelectedSubtitleTrack, autoSubtitle } =
    useSubtitleSessionPartResult;
  const { setAutoSubtitle, subtitleStatus, setSubtitleStatus } =
    useSubtitleSessionPartResult;
  const { userPickedRef, activeSubtitleUri, subtitleTracks } =
    useSubtitleSessionPartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
  return {
    ended,
    setIsPlaying,
    interactControls,
    subtitlePrefs,
    updateSubtitlePrefs,
    subtitleCues,
    embeddedTracks,
    setEmbeddedTracks,
    selectedSubtitleTrack,
    setSelectedSubtitleTrack,
    autoSubtitle,
    subtitleStatus,
    userPickedRef,
    subtitleTracks,
  };
};
