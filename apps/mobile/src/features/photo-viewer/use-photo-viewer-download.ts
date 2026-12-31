import { Directory, File, Paths } from "expo-file-system";
import { useCallback, useState } from "react";
import { toast } from "@/features/shared/store/toast-store";
import { saveFileToGallery } from "@/services/moments/moment-service";

const extensionFor = (uri: string): string => {
  const clean = uri.split("?")[0] ?? uri;
  const match = clean.match(/\.(jpe?g|png|webp|gif|bmp)$/i);
  return match ? `.${match[1].toLowerCase()}` : ".jpg";
};

const isRemote = (uri: string): boolean =>
  uri.startsWith("http://") || uri.startsWith("https://");

const downloadToCache = async (uri: string): Promise<string> => {
  const dir = new Directory(Paths.cache, "cue-photos");
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `cue-photo-${Date.now()}${extensionFor(uri)}`);
  if (target.exists) target.delete();
  await File.downloadFileAsync(uri, target);
  return target.uri;
};

const removeTemp = (uri: string) => {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best effort: the cache can be cleared later.
  }
};

// Saves the photo on screen to the phone gallery. Remote posters download to
// the cache first; local photos are copied straight to the gallery.
export const usePhotoViewerDownload = () => {
  const [saving, setSaving] = useState(false);
  const save = useCallback(
    async (uri: string) => {
      if (saving) return;
      setSaving(true);
      let tempUri: string | undefined;
      try {
        const source = isRemote(uri) ? await downloadToCache(uri) : uri;
        if (source !== uri) tempUri = source;
        const saved = await saveFileToGallery(source);
        if (saved) {
          toast("Photo saved to your gallery.", "success");
        } else {
          toast("Could not save the photo. Check photo access.", "error");
        }
      } catch (error) {
        console.error("Photo download failed:", error);
        toast("Could not save the photo.", "error");
      } finally {
        if (tempUri) removeTemp(tempUri);
        setSaving(false);
      }
    },
    [saving],
  );
  return { save, saving };
};
