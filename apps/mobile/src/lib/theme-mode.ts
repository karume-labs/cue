import type { ThemeMode } from "@/features/shared/store/types";

export const isThemeMode = (value: unknown): value is ThemeMode =>
  value === "device" || value === "light" || value === "dark";
