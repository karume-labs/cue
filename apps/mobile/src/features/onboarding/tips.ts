import {
  Compass,
  Hand,
  Highlighter,
  Library,
  Search as SearchIcon,
} from "lucide-react-native";

// One short tip per place in the app. A tip shows the first time the user
// reaches that place, so every sentence is about the screen they can see.
// Nothing is taught from another screen, and nothing arrives all at once.
export type TipId = "home" | "library" | "highlights" | "player" | "search";

export interface TipContent {
  icon: typeof Compass;
  title: string;
  body: string;
}

export const TIPS: Record<TipId, TipContent> = {
  home: {
    icon: Compass,
    title: "Find something to watch",
    body: "Search for any title at the top. Continue Watching holds what you stopped. Cues are the titles you saved, ready to pick up again.",
  },
  library: {
    icon: Library,
    title: "Your own shelf",
    body: "Saved titles, playlist picks and your downloads wait here. Use the switch at the top to move between Saved and Downloads.",
  },
  highlights: {
    icon: Highlighter,
    title: "The moments you keep",
    body: "Highlights are moments with a note. Clips are the short videos you cut in the player. Both stay here, grouped by title.",
  },
  search: {
    icon: SearchIcon,
    title: "Search forgives a typo",
    body: "Type a title, a place or a person. Titles you keep or watched come first, and a misspelled word still finds them without the network.",
  },
  player: {
    icon: Hand,
    title: "The player answers your taps",
    body: "Tap the picture for the controls. Double tap the middle to play or pause, and double tap a side to jump. Swipe a side for brightness or volume. The scissors cut a clip, and the highlighter keeps a moment.",
  },
};
