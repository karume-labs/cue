import { TmdbKeySettingsContent } from "@/features/settings/components/TmdbKeySettingsContent";
import { useTmdbKeySettingsState } from "@/features/settings/components/TmdbKeySettingsState";

// Settings row for the TMDB key. The row only shows the state; the new key is
// typed in a bottom sheet, and it is saved after one real TMDB request
// accepts it.
interface TmdbKeySettingsProps {
  highlighted?: boolean;
  flashKey?: number;
  onFlashEnd?: () => void;
}

export const TmdbKeySettings = ({
  highlighted,
  flashKey,
  onFlashEnd,
}: TmdbKeySettingsProps = {}) => {
  const state = useTmdbKeySettingsState();
  return (
    <TmdbKeySettingsContent
      state={state}
      highlighted={highlighted}
      flashKey={flashKey}
      onFlashEnd={onFlashEnd}
    />
  );
};
