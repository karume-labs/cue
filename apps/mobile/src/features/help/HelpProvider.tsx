import { HelpProviderContent } from "@/features/help/HelpProviderContent";
import {
  type HelpProviderProps,
  useHelpProviderState,
} from "@/features/help/use-help-provider-state";

export {
  HELP_TIP_MS,
  useHelp,
  useHelpOpen,
} from "@/features/help/use-help-provider-state";

export const HelpProvider = (props: HelpProviderProps) => {
  const state = useHelpProviderState(props);
  return <HelpProviderContent state={state} />;
};
