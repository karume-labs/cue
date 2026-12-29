import { DownloadStorageContent } from "@/features/settings/components/DownloadStorageContent";
import { useDownloadStorageState } from "@/features/settings/components/DownloadStorageState";

export const DownloadStorage = () => {
  const state = useDownloadStorageState();
  return <DownloadStorageContent state={state} />;
};
