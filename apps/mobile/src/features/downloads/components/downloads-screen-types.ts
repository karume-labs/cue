export interface DownloadsScreenProps {
  /** True when drawn inside another screen that already keeps the top inset. */
  embedded?: boolean;
  /** When this number changes, switch to the Active tab and scroll it to the top. */
  showActiveRequest?: number;
  /** When this number changes, open the download settings sheet. */
  openSettingsRequest?: number;
}
