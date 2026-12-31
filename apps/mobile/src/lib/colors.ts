// Design tokens - must match global.css and the tailwind theme.
// Source: docs/design-system/DesignSystem.dc.html palette.
export const BACKGROUND = "#0A0A0B"; // Black
export const CARD = "#141416"; // Surface
export const FOREGROUND = "#FFFFFF"; // White
export const BORDER = "#2E2E34"; // Border
export const MUTED_FOREGROUND = "#A1A1AA"; // Muted text
export const POPOVER = "#141416"; // Surface
export const SECONDARY = "#1F1F23"; // Raised
export const ACCENT = "#2E2E34"; // Border tone for selected rows
export const PRIMARY = "#A78BFA"; // Lavender: primary action on the dark theme
export const ORCHID = "#F0ABFC"; // Rare highlight, e.g. a New badge
export const MIDNIGHT = "#1E1038"; // Tinted selected states, banners, logo
export const NOTIFICATION = "#e5484d"; // --color-notification
export const WARNING = "#F59E0B"; // Warning amber for warnings that are not errors
// Text-field hint. One neutral grey for both themes, because a theme-switched
// placeholderTextColor does not repaint the native placeholder.
export const PLACEHOLDER = "#8A8A93";

export const SHADOW = "#000000"; // Shadows and scrims
export const BOOST = "#5B21B6"; // Player boost range on level tracks
export const SEEK_TRACK = "rgba(178,62,158,0.25)"; // Player seek track
export const SWITCH_TRACK_OFF = "#3f1f4a"; // Switch track before it turns on
export const SWITCH_TRACK_ON = "#b23e9e"; // Switch track when it is on

// Subtitle text colours the user can pick in Settings.
export const SUBTITLE_COLORS = [
  { name: "White", hex: FOREGROUND },
  { name: "Yellow", hex: "#FFEB3B" },
  { name: "Cyan", hex: "#00BCD4" },
  { name: "Green", hex: "#4CAF50" },
  { name: "Red", hex: "#F44336" },
];

/** A hex token with an alpha value, as an `rgba()` colour. */
export const withAlpha = (hex: string, alpha: number): string => {
  const clamped = Math.max(0, Math.min(1, alpha));
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
};
