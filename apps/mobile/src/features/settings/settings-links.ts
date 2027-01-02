import { router } from "@/lib/navigation";

export type SettingsFocus =
  | "tmdb-key"
  | "cues"
  | "source-picking"
  | "advanced-search"
  | "earlier-episodes"
  | "storage";

export const settingsFocusQuery = (focus: string): string | null => {
  switch (focus) {
    case "cues":
      return "Cues";
    case "source-picking":
      return "Source picking";
    case "advanced-search":
      return "Advanced search";
    case "earlier-episodes":
      return "Earlier episodes";
    case "storage":
      return "Storage";
    default:
      return null;
  }
};

export const openSettings = (
  focus?: SettingsFocus,
  fromOnboarding = false,
): void => {
  const pathname = fromOnboarding ? "/onboarding-settings" : "/settings";
  if (!focus) {
    router.push(pathname);
    return;
  }
  router.push({
    pathname,
    params: { focus, flash: String(Date.now()) },
  });
};
