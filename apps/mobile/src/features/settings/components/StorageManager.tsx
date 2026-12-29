import { StorageManagerContent } from "@/features/settings/components/StorageManagerContent";
import { useStorageManagerState } from "@/features/settings/components/StorageManagerState";

export const StorageManager = () => {
  const state = useStorageManagerState();
  return <StorageManagerContent state={state} />;
};
