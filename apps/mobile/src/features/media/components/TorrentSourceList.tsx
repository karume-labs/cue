import { TorrentSourceListContent } from "@/features/media/components/TorrentSourceListContent";
import {
  type TorrentSourceListProps,
  useTorrentSourceListState,
} from "@/features/media/components/use-torrent-source-list-state";

export const TorrentSourceList = (props: TorrentSourceListProps) => {
  const state = useTorrentSourceListState(props);
  return <TorrentSourceListContent state={state} />;
};
