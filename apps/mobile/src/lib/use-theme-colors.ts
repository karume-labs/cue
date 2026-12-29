import { useMemo } from "react";
import { useCSSVariable } from "uniwind";

// Current-theme colours for the places that cannot use a className: navigation
// theme, status bar, icons, gradients and bottom-sheet handles. The values come
// from the same CSS variables as the classes, so light and dark stay in step.
export interface ThemeColors {
  background: string;
  card: string;
  foreground: string;
  border: string;
  mutedForeground: string;
  popover: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  notification: string;
}

const NAMES: string[] = [
  "--color-background",
  "--color-card",
  "--color-foreground",
  "--color-border",
  "--color-muted-foreground",
  "--color-popover",
  "--color-primary",
  "--color-primary-foreground",
  "--color-accent",
  "--color-destructive",
];

const asColor = (
  value: string | number | undefined,
  fallback: string,
): string => (typeof value === "string" ? value : fallback);

export const useThemeColors = (): ThemeColors => {
  const [
    background,
    card,
    foreground,
    border,
    mutedForeground,
    popover,
    primary,
    primaryForeground,
    accent,
    notification,
  ] = useCSSVariable(NAMES);
  // A stable object while the colours stay the same. The root layout feeds this
  // into the navigation theme, so a new identity on every render would rebuild
  // that theme and re-render the whole navigator on unrelated updates.
  return useMemo(
    () => ({
      background: asColor(background, "#0A0A0B"),
      card: asColor(card, "#141416"),
      foreground: asColor(foreground, "#FFFFFF"),
      border: asColor(border, "#2E2E34"),
      mutedForeground: asColor(mutedForeground, "#A1A1AA"),
      popover: asColor(popover, "#141416"),
      primary: asColor(primary, "#A78BFA"),
      primaryForeground: asColor(primaryForeground, "#0A0A0B"),
      accent: asColor(accent, "#2E2E34"),
      notification: asColor(notification, "#e5484d"),
    }),
    [
      background,
      card,
      foreground,
      border,
      mutedForeground,
      popover,
      primary,
      primaryForeground,
      accent,
      notification,
    ],
  );
};
