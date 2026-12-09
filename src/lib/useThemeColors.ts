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

const NAMES = [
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
] as const;

export const useThemeColors = (): ThemeColors => {
  const values = useCSSVariable(NAMES as unknown as string[]) as (
    | string
    | undefined
  )[];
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
  ] = values;
  return {
    background: background ?? "#0A0A0B",
    card: card ?? "#141416",
    foreground: foreground ?? "#FFFFFF",
    border: border ?? "#2E2E34",
    mutedForeground: mutedForeground ?? "#A1A1AA",
    popover: popover ?? "#141416",
    primary: primary ?? "#A78BFA",
    primaryForeground: primaryForeground ?? "#0A0A0B",
    accent: accent ?? "#2E2E34",
    notification: notification ?? "#e5484d",
  };
};
