export interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  getPlayerState: () => number;
}

export interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    },
  ) => YTPlayer;
}

export type Status = "loading" | "idle" | "blocked" | "playing" | "paused";

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

// Low background level, reached slowly so the song fades in and never
// starts with a jump. Out of 100, the YouTube player's volume scale.
export const TARGET_VOLUME = 14;
export const FADE_IN_MS = 2400;
export const FADE_OUT_MS = 500;
export const AUTOPLAY_CHECK_MS = 2200;
export const GESTURE_CHECK_MS = 1600;
export const YT_STATE_ENDED = 0;
export const YT_STATE_PLAYING = 1;
export const YT_STATE_PAUSED = 2;
export const YT_STATE_BUFFERING = 3;

export interface ThemeSongContext {
  root: HTMLElement;
  videoId: string;
  songTitle: string;
  mount: HTMLElement | null;
  toggle: HTMLButtonElement | null;
  sub: HTMLElement | null;
  player: YTPlayer | null;
  ready: boolean;
  status: Status;
  reading: boolean;
  userPaused: boolean;
  hasPlayed: boolean;
  pausedForHidden: boolean;
  pendingGesture: boolean;
  fadeFrame: number;
  fadeTimer: ReturnType<typeof setTimeout> | undefined;
  checkTimer: ReturnType<typeof setTimeout> | undefined;
  defaultSub: string;
}
