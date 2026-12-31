import { Hand, Library, Pin } from "lucide-react-native";

// One short tip per place in the app. A tip shows the first time the user
// reaches that place, so every sentence is about the screen they can see.
// Nothing is taught from another screen, and nothing arrives all at once.
export type TipId = "library" | "moments" | "player";

export interface TipContent {
  icon: typeof Library;
  title: string;
  body: string;
}

export const TIPS: Record<TipId, TipContent> = {
  library: {
    icon: Library,
    title: "Your own shelf",
    body: "Saved titles, playlist picks and your downloads wait here. Use the switch at the top to move between Saved and Downloads.",
  },
  moments: {
    icon: Pin,
    title: "The moments you keep",
    body: "Moments are the moments you keep: the range you marked, a short note about it, and the video file when you export one. They stay here, grouped by title.",
  },
  player: {
    icon: Hand,
    title: "The player answers your taps",
    body: "Tap the picture for the controls. Double tap the middle to play or pause, and double tap a side to jump. Swipe a side for brightness or volume. The pin opens a moment: mark the range, then save the moment or export the video. Short notes on the picture only tell you what changed and fade on their own; they are not buttons. Swipe in from an edge to leave the player.",
  },
};
