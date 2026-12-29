import type * as FileSystem from "expo-file-system/legacy";
import type { ModelFileName } from "@/features/advanced-search/model/manifest";

export interface AdvancedSearchDownloader {
  cancelled: boolean;
  resumable: FileSystem.DownloadResumable | null;
  fail(message: string): void;
  downloadFile(
    name: ModelFileName,
    url: string,
    completedBytes: number,
    total: number,
  ): Promise<boolean>;
}
