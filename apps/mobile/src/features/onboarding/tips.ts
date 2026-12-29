import { Compass, Hand, Library, Scissors } from "lucide-react-native";

// One short tip per place in the app. A tip shows the first time the user
// reaches that place, so every sentence is about the screen they can see.
// Nothing is taught from another screen, and nothing arrives all at once.
export type TipId = "home" | "library" | "clips" | "player";

export interface TipContent {
  icon: typeof Compass;
  title: string;
  body: string;
}

export const TIPS: Record<TipId, TipContent> = {
  home: {
    icon: Compass,
    title: "Find something to watch",
    body: "Search for any title at the top; a mistyped word still finds what you keep. Continue Watching holds what you stopped. Cues are the titles you saved, ready to pick up again. A message with a labelled button such as Undo can be tapped. A plain note has no button and fades on its own. Swipe in from the left or right edge to go back. While you swipe, the screen you came from shows behind this one. Lift your finger to go back, or slide back to the edge to stay.",
  },
  library: {
    icon: Library,
    title: "Your own shelf",
    body: "Saved titles, playlist picks and your downloads wait here. Use the switch at the top to move between Saved and Downloads.",
  },
  clips: {
    icon: Scissors,
    title: "The moments you keep",
    body: "Clips are the moments you keep: the range you marked, a short note about it, and the video file when you export one. They stay here, grouped by title.",
  },
  player: {
    icon: Hand,
    title: "The player answers your taps",
    body: "Tap the picture for the controls. Double tap the middle to play or pause, and double tap a side to jump. Swipe a side for brightness or volume. The scissors open a clip: mark the range, then save the moment or export the video. Short notes on the picture only tell you what changed and fade on their own; they are not buttons. Swipe in from an edge to leave the player.",
  },
};
