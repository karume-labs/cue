import { TorrentFilterButtonContent } from "@/features/media/components/TorrentFilterButtonContent";
import {
  type TorrentFilterButtonProps,
  useTorrentFilterButtonState,
} from "@/features/media/components/TorrentFilterButtonState";

// Filter icon for the sources search bar: release type for shows and the
// duplicate-release switch, in one bottom sheet.
export const TorrentFilterButton = (props: TorrentFilterButtonProps) => {
  const state = useTorrentFilterButtonState(props);
  return <TorrentFilterButtonContent state={state} />;
};
