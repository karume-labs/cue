import { SubtitlePreferences } from "@/features/shared/store/types-helpers";
import { FOREGROUND } from "@/lib/colors";

export {
  AppSettings,
  AppState,
  CueLevel,
  DownloadMode,
  DownloadState,
  HistoryViewMode,
  PreviousEpisodesChoice,
  SourcePickMode,
  ThemeMode,
  WatchHistoryEntry,
} from "@/features/shared/store/types-helpers";
export { SubtitlePreferences };

export const DEFAULT_SUBTITLE_PREFS: SubtitlePreferences = {
  fontSize: 20,
  color: FOREGROUND,
  backgroundOpacity: 0.6,
  enabled: true,
  delay: 0,
  position: 10,
};
