import { MomentsFilterButtonContent } from "@/features/moments/components/MomentsFilterButtonContent";
import {
  type MomentsFilterButtonProps,
  useMomentsFilterButtonState,
} from "@/features/moments/components/MomentsFilterButtonState";

export type {
  MomentKindFilter,
  MomentOriginFilter,
} from "@/features/moments/components/MomentsFilterButtonState";

export const MomentsFilterButton = (props: MomentsFilterButtonProps) => {
  const state = useMomentsFilterButtonState(props);
  return <MomentsFilterButtonContent state={state} />;
};
