import { useWindowDimensions } from "react-native";

// The widest a column of text or a settings list gets. Past this the eye has to
// travel too far from one line to the next, so wide screens keep a centred
// column and fill the rest with background.
export const MAX_CONTENT_WIDTH = 720;

export interface Responsive {
  /** Window width in dp. */
  width: number;
  /** Window height in dp. */
  height: number;
  /** The user's font size setting, 1 for the default size. */
  fontScale: number;
  /** Poster columns that fit the width. */
  columns: number;
  /** A narrow phone: side padding is reduced so the content keeps its room. */
  compact: boolean;
  /** A tablet, or a phone on its side. */
  wide: boolean;
  /** A window too low for a fixed stack: scrolling matters most here. */
  short: boolean;
  /** Side space that suits the width. */
  gutter: number;
}

export const columnsFor = (width: number): number => {
  if (width >= 900) return 4;
  if (width >= 600) return 3;
  return 2;
};

export const gutterFor = (width: number): number => {
  if (width >= 600) return 32;
  if (width < 360) return 16;
  return 20;
};

export const useResponsive = (): Responsive => {
  const { width, height, fontScale } = useWindowDimensions();
  return {
    width,
    height,
    fontScale,
    columns: columnsFor(width),
    compact: width < 360,
    wide: width >= 600,
    short: height < 680,
    gutter: gutterFor(width),
  };
};
