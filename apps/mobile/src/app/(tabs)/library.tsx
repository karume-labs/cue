import { LibraryScreenContent } from "@/features/shared/components/LibraryScreenContent";
import { useLibraryScreenState } from "@/features/shared/components/LibraryScreenState";

const LibraryScreen = () => {
  const state = useLibraryScreenState();
  return <LibraryScreenContent state={state} />;
};

export default LibraryScreen;
