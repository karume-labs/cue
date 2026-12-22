import * as ScreenOrientation from "expo-screen-orientation";

// One pending delayed restore. A new player calls the cancel function before
// it locks landscape, so an old exit can never unlock the new player.
let pendingRestore: ReturnType<typeof setTimeout> | null = null;
let restoreToken = 0;

export const cancelSystemOrientationRestore = () => {
  restoreToken += 1;
  if (pendingRestore) {
    clearTimeout(pendingRestore);
    pendingRestore = null;
  }
};

// Return the window to the app's portrait lock after the player. Do not use
// OrientationLock.DEFAULT: on Android it becomes "unspecified" and on iOS it
// allows every orientation except upside down, so with auto-rotate on the
// non-player screens would follow the sensor into landscape. PORTRAIT_UP
// matches the "portrait" setting in app.json and keeps every screen except the
// player upright, with auto-rotate on or off.
export const restoreSystemOrientation = () => {
  cancelSystemOrientationRestore();
  const token = restoreToken;
  const apply = () =>
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);

  apply().catch((error) => {
    if (token !== restoreToken) return;
    console.warn("[orientation] portrait restore failed, retrying", error);
    ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT,
    ).catch((fallbackError) => {
      console.warn("[orientation] portrait fallback failed", fallbackError);
    });
  });

  // A native pop or swipe-back can finish after the first call. Repeat once
  // the screen under the player has focus so the window is not left in the
  // player's landscape lock. A new player cancels this timer on mount.
  pendingRestore = setTimeout(() => {
    pendingRestore = null;
    if (token !== restoreToken) return;
    apply().catch(() => {});
  }, 350);
};
