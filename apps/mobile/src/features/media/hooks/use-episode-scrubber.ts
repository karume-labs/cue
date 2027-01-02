import { useRef } from "react";
import {
  type LayoutChangeEvent,
  useWindowDimensions,
  type ViewInstance,
} from "react-native";
import type { TvEpisode } from "@/types/movie";

export interface EpisodeScrubRange {
  /** Top of the rows in scroll content units (the scroll view starts at the window top). */
  top: number;
  /** Height of all rows together. */
  height: number;
}

interface UseEpisodeScrubberOptions {
  /** Episodes in the order the list shows them. */
  episodes: TvEpisode[];
  /** Use SxEy in the bubble when the list spans several seasons. */
  showSeason?: boolean;
  /** Current scroll offset of the scroll view that holds the rows. */
  getScrollY: () => number;
  /** Moves that scroll view to a content offset. */
  scrollToY: (y: number, animated: boolean) => void;
  /** Asks a paged list to show the row for an index before the jump. */
  onNeedIndex?: (index: number) => void;
  /** Reports where the rows sit, or null when no rows show. */
  onRangeChange?: (range: EpisodeScrubRange | null) => void;
}

// Rough height of one episode row, used only until the real row is measured.
const FALLBACK_ROW_HEIGHT = 124;
// The chosen row lands about a third of the way down the window.
const ALIGN_RATIO = 0.3;

// Keeps the measurements the quick-scroll bar needs: where the rows sit in the
// scroll view and where a given row is, so a jump can move the parent scroll
// view to it. Row layouts stay valid until a row moves or unmounts, and a
// moved or new row reports its layout again.
export const useEpisodeScrubber = ({
  episodes,
  showSeason = false,
  getScrollY,
  scrollToY,
  onNeedIndex,
  onRangeChange,
}: UseEpisodeScrubberOptions) => {
  const { height: windowHeight } = useWindowDimensions();
  const listRef = useRef<ViewInstance>(null);
  const rowLayouts = useRef(new Map<number, { y: number; height: number }>());
  const pendingIndex = useRef<number | null>(null);
  const optionsRef = useRef({
    episodes,
    showSeason,
    getScrollY,
    scrollToY,
    onNeedIndex,
    onRangeChange,
  });
  optionsRef.current = {
    episodes,
    showSeason,
    getScrollY,
    scrollToY,
    onNeedIndex,
    onRangeChange,
  };
  const windowHeightRef = useRef(windowHeight);
  windowHeightRef.current = windowHeight;

  const scrollToListY = (y: number, animated: boolean) => {
    const list = listRef.current;
    if (!list) return;
    list.measureInWindow((_x, top) => {
      const options = optionsRef.current;
      const target =
        options.getScrollY() + top + y - windowHeightRef.current * ALIGN_RATIO;
      options.scrollToY(Math.max(0, target), animated);
    });
  };

  const averageRowHeight = () => {
    const layouts = Array.from(rowLayouts.current.values());
    if (layouts.length === 0) return FALLBACK_ROW_HEIGHT;
    const total = layouts.reduce((sum, layout) => sum + layout.height, 0);
    return total / layouts.length;
  };

  return {
    /** Ref for the View that holds every row. */
    listRef,
    /** Layout handler for the View that holds every row. */
    onListLayout: (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      const list = listRef.current;
      if (!list || !optionsRef.current.onRangeChange) return;
      list.measureInWindow((_x, top) => {
        const options = optionsRef.current;
        options.onRangeChange?.({
          top: options.getScrollY() + top,
          height,
        });
      });
    },
    /** Layout handler for the row wrapper at a 0-based index. */
    onRowLayout: (index: number, event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      rowLayouts.current.set(index, { y, height });
      if (pendingIndex.current !== index) return;
      pendingIndex.current = null;
      scrollToListY(y, false);
    },
    /** Bubble text for the item at a 0-based index, for example "E12". */
    labelAt: (index: number) => {
      const { episodes: list, showSeason: withSeason } = optionsRef.current;
      const episode = list[index];
      if (!episode) return "";
      return withSeason
        ? `S${episode.seasonNumber}E${episode.episodeNumber}`
        : `E${episode.episodeNumber}`;
    },
    /** Moves the row at a 0-based index into view. */
    jumpTo: (index: number, animated: boolean) => {
      const list = optionsRef.current.episodes;
      if (index < 0 || index >= list.length) return;
      optionsRef.current.onNeedIndex?.(index);
      const row = rowLayouts.current.get(index);
      if (row) {
        pendingIndex.current = null;
        scrollToListY(row.y, animated);
        return;
      }
      // The row is not rendered or measured yet. Move to a rough spot now;
      // the row's first layout lands on the exact spot.
      pendingIndex.current = index;
      scrollToListY(index * averageRowHeight(), false);
    },
  };
};
