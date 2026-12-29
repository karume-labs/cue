import { useEffect } from "react";
import type { SelectedTrack } from "react-native-video";
import { SelectedTrackType } from "react-native-video";
import type { SubtitleSessionOptions } from "@/features/player/hooks/subtitle-session-options";
import { useSubtitleSessionPart2 } from "@/features/player/hooks/use-use-subtitle-session-part-2";

export type {
  SubtitleSessionOptions,
  SubtitleStatus,
} from "@/features/player/hooks/subtitle-session-options";

// Subtitle state for the player: embedded tracks surface via onLoad, an
// external .srt/.vtt next to a downloaded video is parsed and rendered through
// SubtitleOverlay (works on every platform). Cast track selection is synced by
// the screen, which owns the cast client.
export const useSubtitleSession = (options: SubtitleSessionOptions) => {
  const useSubtitleSessionPart2Result = useSubtitleSessionPart2(options);
  const { ended, setIsPlaying, interactControls } =
    useSubtitleSessionPart2Result;
  const { subtitlePrefs, updateSubtitlePrefs, subtitleCues } =
    useSubtitleSessionPart2Result;
  const { embeddedTracks, setEmbeddedTracks, selectedSubtitleTrack } =
    useSubtitleSessionPart2Result;
  const { setSelectedSubtitleTrack, autoSubtitle, subtitleStatus } =
    useSubtitleSessionPart2Result;
  const { userPickedRef, subtitleTracks } = useSubtitleSessionPart2Result;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
