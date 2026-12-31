// Shared shape and helpers for the Settings search catalogue.
export interface SettingsSearchDoc {
  id: string;
  section: string;
  title: string;
  subtitle: string;
  keywords: string[];
}

export const settingsSearchDoc = (
  id: string,
  section: string,
  title: string,
  subtitle: string,
  keywords: string,
): SettingsSearchDoc => ({
  id,
  section,
  title,
  subtitle,
  // Every row answers to "settings" so that one word shows the full list.
  keywords: [...keywords.split(", "), "setting", "settings"],
});

export const settingsDocText = (entry: SettingsSearchDoc): string =>
  [entry.title, entry.subtitle, entry.section, ...entry.keywords].join(". ");
