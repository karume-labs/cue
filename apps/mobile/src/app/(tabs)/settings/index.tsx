import { SettingsScreenContent } from "@/features/settings/components/SettingsScreenContent";
import { useSettingsScreenState } from "@/features/settings/components/use-settings-screen-state";

const SettingsScreen = () => {
  const state = useSettingsScreenState();
  return <SettingsScreenContent state={state} />;
};

export default SettingsScreen;
