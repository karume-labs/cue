import { ClipsFilterButtonContent } from "@/features/clips/components/ClipsFilterButtonContent";
import {
  type ClipsFilterButtonProps,
  useClipsFilterButtonState,
} from "@/features/clips/components/ClipsFilterButtonState";

export type {
  ClipKindFilter,
  ClipOriginFilter,
} from "@/features/clips/components/ClipsFilterButtonState";

export const ClipsFilterButton = (props: ClipsFilterButtonProps) => {
  const state = useClipsFilterButtonState(props);
  return <ClipsFilterButtonContent state={state} />;
};
