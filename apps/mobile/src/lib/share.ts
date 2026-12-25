import { Share } from "react-native";

// Shared links use the Cue site's /open page, which hands the link straight to
// the app (cue://media/...) and shows a download button when Cue is not
// installed. A link stays readable and clickable in any chat app.
const OPEN_PAGE = "https://cue.karume.one/open?to=";

export const storyUrlFor = (path: string): string =>
  `${OPEN_PAGE}${encodeURIComponent(path)}`;

export const mediaPath = (type: "movie" | "tv", id: number | string): string =>
  `/media/${type}/${id}`;

/** Opens the system share sheet with a title and a link that opens the app. */
export const shareMedia = async (options: {
  title: string;
  path: string;
  note?: string;
}): Promise<void> => {
  const { title, path, note } = options;
  const lines = [title, note, storyUrlFor(path)].filter(Boolean);
  try {
    await Share.share({
      title,
      message: lines.join("\n"),
    });
  } catch (error) {
    console.warn("[share] could not open the share sheet", error);
  }
};
