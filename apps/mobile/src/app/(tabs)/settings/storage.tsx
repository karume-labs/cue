import { StorageScreenContent } from "@/features/settings/components/StorageScreenContent";
import { useStorageScreenState } from "@/features/settings/components/use-storage-screen-state";

const StorageScreen = () => {
  const state = useStorageScreenState();
  return <StorageScreenContent state={state} />;
};

export default StorageScreen;
