import { BackupManagerContent } from "@/features/settings/components/BackupManagerContent";
import { useBackupManagerState } from "@/features/settings/components/BackupManagerState";

export const BackupManager = () => {
  const state = useBackupManagerState();
  return <BackupManagerContent state={state} />;
};
