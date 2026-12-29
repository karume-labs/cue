import { ChoiceSettingContent } from "@/features/settings/components/ChoiceSettingContent";
import {
  type ChoiceSettingProps,
  useChoiceSettingState,
} from "@/features/settings/components/ChoiceSettingState";

export type { ChoiceOption } from "@/features/settings/components/ChoiceSettingState";

/**
 * A settings card row that shows the current choice first, with a bottom
 * sheet for the options. The choice is saved with the primary button.
 */
export const ChoiceSetting = <T extends string>(
  props: ChoiceSettingProps<T>,
) => {
  const state = useChoiceSettingState(props);
  return <ChoiceSettingContent state={state} />;
};
