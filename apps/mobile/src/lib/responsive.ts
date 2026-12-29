import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

// Shared breakpoints, based on the current window width in dp, so phones,
// tablets, foldables and split-screen windows all use the same layout rules.
//   compact  < 600   phones in portrait
//   medium   600-839 tablets in portrait, phones on their side
//   expanded >= 840  tablets on their side, large windows
export type Breakpoint = "compact" | "medium" | "expanded";

export const BREAKPOINT_MEDIUM = 600;
export const BREAKPOINT_EXPANDED = 840;

// The widest a column of text or a settings list gets. Past this the eye has to
// travel too far from one line to the next, so wide screens keep a centred
// column and fill the rest with background.
export const MAX_CONTENT_WIDTH = 720;

// Below this height a window is too short for a fixed stack of controls.
export const SHORT_WINDOW_HEIGHT = 680;

// The left side rail replaces the bottom tabs on expanded windows. It floats
// over the screen content, so screens keep the full width and stay centred.
export const SIDE_RAIL_WIDTH = 76;
export const SIDE_RAIL_GUTTER = 12;

export const breakpointFor = (width: number): Breakpoint => {
  if (width >= BREAKPOINT_EXPANDED) return "expanded";
  if (width >= BREAKPOINT_MEDIUM) return "medium";
  return "compact";
};

export interface Responsive {
  /** Window width in dp. */
  width: number;
  /** Window height in dp. */
  height: number;
  /** The user's font size setting, 1 for the default size. */
  fontScale: number;
  /** The active width breakpoint. */
  breakpoint: Breakpoint;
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
  /** True when the side rail replaces the bottom tabs. */
  sideRail: boolean;
  /** True when two panes sit side by side (and there is height for both). */
  panes: boolean;
}

export const columnsFor = (width: number): number => {
  if (width >= BREAKPOINT_EXPANDED) return 4;
  if (width >= BREAKPOINT_MEDIUM) return 3;
  return 2;
};

export const gutterFor = (width: number): number => {
  if (width >= BREAKPOINT_EXPANDED) return 32;
  if (width >= BREAKPOINT_MEDIUM) return 24;
  if (width < 360) return 16;
  return 20;
};

// Two panes need width for both and height for each to show a useful amount;
// a short landscape window keeps one scrolling column instead.
export const panesFor = (width: number, height: number): boolean =>
  width >= BREAKPOINT_EXPANDED && height >= 560;

// Bottom sheet snap points. On a short window the usual snap point leaves too
// little room for the sheet footer and its content. On those windows every
// sheet opens near full height, so the footer and the scroll area both fit.
export const useSheetSnapPoints = (...snapPoints: string[]): string[] => {
  const { height } = useWindowDimensions();
  const key = snapPoints.join(",");
  return useMemo(() => {
    const points = key === "" ? [] : key.split(",");
    if (height >= SHORT_WINDOW_HEIGHT) return points;
    return points.map((point) => {
      const value = Number.parseFloat(point);
      return Number.isFinite(value) && value < 92 ? "92%" : point;
    });
  }, [height, key]);
};

export const useResponsive = (): Responsive => {
  const { width, height, fontScale } = useWindowDimensions();
  const breakpoint = breakpointFor(width);
  const sideRail = breakpoint === "expanded";
  return {
    width,
    height,
    fontScale,
    breakpoint,
    columns: columnsFor(width),
    compact: width < 360,
    wide: width >= BREAKPOINT_MEDIUM,
    short: height < SHORT_WINDOW_HEIGHT,
    gutter: gutterFor(width),
    sideRail,
    panes: panesFor(width, height),
  };
};
