import { DownloadsScreenContent } from "@/features/downloads/components/DownloadsScreenContent";
import {
  type DownloadsScreenProps,
  useDownloadsScreenState,
} from "@/features/downloads/components/use-downloads-screen-state";

const DownloadsScreen = (props: DownloadsScreenProps) => {
  const state = useDownloadsScreenState(props);
  return <DownloadsScreenContent state={state} />;
};

export default DownloadsScreen;
