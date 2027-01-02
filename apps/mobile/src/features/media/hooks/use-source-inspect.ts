import { useEffect, useState } from "react";
import { inspectSourceFiles } from "@/features/media/services/source-inspect";
import {
  fetchSourceDetails,
  initialSourceDetails,
  type SourceDetails,
} from "@/services/torrents/source-details";
import type { MovieTorrent, TorrentFileInfo } from "@/types/movie";

export interface InspectFilesState {
  loading: boolean;
  error?: string;
  files: TorrentFileInfo[];
  total: number;
  videos: number;
  totalBytes: number;
}

const EMPTY_FILES: InspectFilesState = {
  loading: false,
  files: [],
  total: 0,
  videos: 0,
  totalBytes: 0,
};

const useSourceInspect = (
  open: boolean,
  torrent: MovieTorrent | null,
  fallbackTitle: string,
) => {
  const [details, setDetails] = useState<SourceDetails | null>(null);
  const [files, setFiles] = useState<InspectFilesState>(EMPTY_FILES);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    if (!open || !torrent) return;
    let active = true;
    setDetails(initialSourceDetails(torrent));
    setLoadingDetails(true);
    setFiles({ ...EMPTY_FILES, loading: true });

    fetchSourceDetails(torrent)
      .then((result) => {
        if (active) setDetails(result);
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });

    inspectSourceFiles(torrent, fallbackTitle)
      .then((result) => {
        if (active) setFiles({ loading: false, ...result });
      })
      .catch(() => {
        if (active) {
          setFiles({
            ...EMPTY_FILES,
            loading: false,
            error: "Could not read files.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [open, torrent, fallbackTitle]);

  return { details, files, loadingDetails };
};

export { useSourceInspect };
