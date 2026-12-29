import * as DocumentPicker from "expo-document-picker";
import { toast } from "@/features/shared/store/toast-store";
import { router } from "@/lib/navigation";
import { notifyOpening } from "@/lib/navigation-toast";

// Title shown in the player for a file the user picked from this device. The
// extension is dropped, like a title: "Inception.mp4" becomes "Inception".
export const pickedFileTitle = (name: string): string => {
  const fileName = name.split("/").pop()?.trim() || name.trim();
  const base = fileName.replace(/\.[^.]+$/, "").trim();
  return base || fileName || "Video";
};

// Plays a file or address the app did not index: the player opens it directly
// (mode "url"), with no TMDB record, download or copy.
export const playFileUri = (uri: string, name: string): void => {
  router.push({
    pathname: "/player/[type]/[id]",
    params: {
      type: "movie",
      id: "0",
      mode: "url",
      url: encodeURIComponent(uri),
      name: encodeURIComponent(name),
    },
  });
};

// Opens the phone's own file picker for a video and plays the picked file in
// the player, like a local file player. Returns false when the picker is
// closed without a pick.
export const pickFileToPlay = async (): Promise<boolean> => {
  try {
    // Copy the picked file into the app cache: the raw content:// URI has no
    // read permission when the native player opens it later, and the cache
    // copy gives the player a file:// URI the app owns.
    notifyOpening("file picker");
    const result = await DocumentPicker.getDocumentAsync({
      type: "video/*",
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset) return false;
    playFileUri(asset.uri, pickedFileTitle(asset.name));
    return true;
  } catch (error) {
    console.error("Could not open the file picker:", error);
    toast("Could not open the file picker.", "error");
    return false;
  }
};
