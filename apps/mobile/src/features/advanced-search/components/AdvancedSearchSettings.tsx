import { AdvancedSearchSettingsContent } from "@/features/advanced-search/components/AdvancedSearchSettingsContent";
import { useAdvancedSearchSettingsState } from "@/features/advanced-search/components/AdvancedSearchSettingsState";

/**
 * The Settings row and its sheets. The row tells the truth at a glance; the
 * sheets do the two destructive-ish things: a download, and a delete.
 */
export const AdvancedSearchSettings = () => {
  const state = useAdvancedSearchSettingsState();
  return <AdvancedSearchSettingsContent state={state} />;
};
