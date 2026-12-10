// One shared flag for "a video is playing right now". The credit refresh asks
// it before any request, so nothing competes with a stream, and the surfaces
// never draw while it is true.

let playbackActive = false;

export const setPlaybackActive = (value: boolean): void => {
  playbackActive = value;
};

export const isPlaybackActive = (): boolean => playbackActive;
