import { SettingsCuesSection } from "@/features/settings/components/SettingsCuesSection";
import { SettingsHistorySection } from "@/features/settings/components/SettingsHistorySection";
import type { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";

interface SettingsScreenContentPart2Props {
  state: ReturnType<typeof useSettingsScreenState>;
}

export const SettingsScreenContentPart2 = ({
  state,
}: SettingsScreenContentPart2Props) => (
  <>
    <SettingsCuesSection state={state} />
    <SettingsHistorySection state={state} />
  </>
);
