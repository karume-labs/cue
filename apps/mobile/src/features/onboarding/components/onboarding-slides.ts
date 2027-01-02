import type { LucideIcon } from "lucide-react-native";
import {
  Bell,
  HardDrive,
  HardDriveDownload,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react-native";
import type { PermissionSlideType } from "@/features/onboarding/components/PermissionSlide";

// Hello, the key, source picking, notifications, saving to the gallery,
// advanced search, then the other permissions the app uses later (files
// access, brightness, app installs). Each permission has its own step and asks
// only when its button is tapped.
export type SlideType =
  | "welcome"
  | "tmdbKey"
  | "sourcePick"
  | "gallery"
  | "advancedSearch"
  | "storage"
  | "notifications"
  | "allFiles"
  | "brightness"
  | "installApps";

export interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  type: SlideType;
  icon: LucideIcon;
  permission?: PermissionSlideType;
}

export interface PermissionState {
  notifications: boolean;
  writeSettings: boolean;
  allFiles: boolean;
  installApps: boolean;
}

// Index of the advanced search slide. A user who already answered that step
// starts right after it.
export const ADVANCED_SLIDE_INDEX = 5;

export const TMDB_KEY_SLIDE: OnboardingSlide = {
  id: "tmdbKey",
  title: "Add your TMDB key.",
  description:
    "Cue needs a free TMDB API key to load movie and show info. Get one at themoviedb.org, then paste it here. It is stored encrypted on this device.",
  type: "tmdbKey",
  icon: Settings,
};

export const BASE_SLIDES: OnboardingSlide[] = [
  {
    id: "welcome",
    title: "Welcome to Cue",
    description: "",
    type: "welcome",
    icon: Sparkles,
  },
  TMDB_KEY_SLIDE,
  {
    id: "sourcePick",
    title: "Play starts the right episode.",
    description:
      "Tap Play on a show card to resume the episode you were watching, or start a new show at S1E1. Download follows the same rule. Cue picks the best healthy source for your internet speed. Tap a poster to open the show page and choose any episode.",
    type: "sourcePick",
    icon: Zap,
  },
  {
    id: "notifications",
    title: "Stay in the loop.",
    description:
      "Allow Cue to send notifications when a bookmarked title gets a new release, a download finishes, or an update is ready.",
    type: "notifications",
    icon: Bell,
    permission: "notifications",
  },
  {
    id: "gallery",
    title: "Save moments and photos to your gallery.",
    description:
      "Allow Cue to save moments, photos and screenshots to a Cue album in your photo library, so you can share them from your phone.",
    type: "gallery",
    icon: HardDriveDownload,
    permission: "mediaLibrary",
  },
  {
    id: "advancedSearch",
    title: "Search that understands you.",
    description:
      "Advanced search finds a title from a description, not only from its name. It runs on this phone, so it works offline.",
    type: "advancedSearch",
    icon: Sparkles,
  },
  {
    id: "allFiles",
    title: "Let Cue use your storage.",
    description:
      "Cue keeps downloads, moments, photos and backups in one Cue folder so they survive an app uninstall.",
    type: "allFiles",
    icon: HardDrive,
    permission: "allFiles",
  },
  {
    id: "storage",
    title: "Where your files live.",
    description:
      "Cue saves downloads, moments, photos and backups in one Cue folder on this device. Cue picks the folder for you. You can still allow saving to your gallery so a moment can leave the app, and change the gallery setting later.",
    type: "storage",
    icon: HardDriveDownload,
  },
  {
    id: "brightness",
    title: "Adjust brightness in the player.",
    description:
      "Swipe the left edge of the video to change screen brightness, and the right edge to change volume. Android needs one permission for brightness.",
    type: "brightness",
    icon: Sun,
    permission: "writeSettings",
  },
  {
    id: "installApps",
    title: "Install updates from Cue.",
    description:
      "Cue downloads its updates and opens the Android install screen for you. Android needs your permission for app installs.",
    type: "installApps",
    icon: Smartphone,
    permission: "installApps",
  },
];
