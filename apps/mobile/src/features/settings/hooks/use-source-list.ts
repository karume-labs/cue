import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { playFileUri } from "@/features/player/lib/play-file-from-device";
import type {
  BrowseState,
  RemoveTarget,
} from "@/features/settings/components/sources-types";
import { listSourceFiles } from "@/services/sources/browse-source";
import { checkSource } from "@/services/sources/validate-source";
import { useSourcesStore } from "@/stores/sources-store";

export const useSourceList = () => {
  const sources = useSourcesStore((store) => store.sources);
  const removeSource = useSourcesStore((store) => store.removeSource);
  const setStatus = useSourcesStore((store) => store.setStatus);
  const [busy, setBusy] = useState<string | null>(null);
  // A source is the way to a whole library, so removing one asks first.
  const [pendingRemove, setPendingRemove] = useState<RemoveTarget | null>(null);
  // The folder listing of one server, opened from its row.
  const [browse, setBrowse] = useState<BrowseState | null>(null);
  const listSheetRef = useRef<BottomSheetModal>(null);
  const [listOpen, setListOpen] = useState(false);

  const openList = () => {
    setListOpen(true);
    listSheetRef.current?.present();
  };

  const openBrowse = async (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    setBrowse({ name: source.name, loading: true, files: [] });
    const result = await listSourceFiles(source);
    setBrowse({
      name: source.name,
      loading: false,
      files: result.files,
      error: result.error,
    });
  };

  const runCheck = async (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    setBusy(id);
    const check = await checkSource(source);
    setStatus(id, check.status, check.message);
    setBusy(null);
  };

  const confirmRemove = () => {
    if (pendingRemove) removeSource(pendingRemove.id);
    setPendingRemove(null);
  };

  const playFromList = (uri: string, name: string) => {
    listSheetRef.current?.dismiss();
    // The player takes the link directly: no TMDB record and no download.
    playFileUri(uri, name);
  };

  return {
    sources,
    busy,
    pendingRemove,
    setPendingRemove,
    browse,
    setBrowse,
    listSheetRef,
    listOpen,
    setListOpen,
    openList,
    openBrowse,
    runCheck,
    confirmRemove,
    playFromList,
  };
};
