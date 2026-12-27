import * as ScreenOrientation from "expo-screen-orientation";

// One pending delayed restore. A new player calls the cancel function before
// it locks landscape, so an old exit can never unlock the new player.
let pendingRestore: ReturnType<typeof setTimeout> | null = null;
let restoreVersion = 0;
let playerLockVersion = 0;
let playerActive = false;
// The portrait lock the app had before the player opened. Restored on leave,
// in the background, and while PiP is showing. Kept separate from the
// landscape lock so a resume or PiP return never overwrites it.
let previousPortraitLock = ScreenOrientation.OrientationLock.PORTRAIT_UP;

const FALLBACK_LOCK = ScreenOrientation.OrientationLock.PORTRAIT_UP;

// Only a portrait lock is safe to restore. The app is portrait outside the
// player, so a DEFAULT/UNSPECIFIED or landscape value (for example after a
// crash or a stale native lock) must fall back to portrait instead of leaving
// the next screen free to rotate.
const isPortraitLock = (lock: ScreenOrientation.OrientationLock): boolean =>
  lock === ScreenOrientation.OrientationLock.PORTRAIT_UP ||
  lock === ScreenOrientation.OrientationLock.PORTRAIT ||
  lock === ScreenOrientation.OrientationLock.PORTRAIT_DOWN;

export const cancelSystemOrientationRestore = () => {
  restoreVersion += 1;
  if (pendingRestore) {
    clearTimeout(pendingRestore);
    pendingRestore = null;
  }
};

const applyLock = (lock: ScreenOrientation.OrientationLock, version: number) =>
  ScreenOrientation.lockAsync(lock).catch((error) => {
    if (version !== restoreVersion) return;
    console.warn("[orientation] lock failed, retrying with fallback", error);
    ScreenOrientation.lockAsync(FALLBACK_LOCK).catch((fallbackError) => {
      console.warn("[orientation] fallback lock failed", fallbackError);
    });
  });

// Return the window to the app's portrait lock after the player. Do not use
// OrientationLock.DEFAULT: on Android it becomes "unspecified" and on iOS it
// allows every orientation except upside down, so with auto-rotate on the
// non-player screens would follow the sensor into landscape.
export const restoreSystemOrientation = () => {
  cancelSystemOrientationRestore();
  playerActive = false;
  playerLockVersion += 1;
  const version = restoreVersion;
  const target = previousPortraitLock;
  previousPortraitLock = FALLBACK_LOCK;

  void applyLock(target, version);

  // A native pop or swipe-back can finish after the first call. Repeat once
  // the screen under the player has focus so the window is not left in the
  // player's landscape lock. A new player cancels this timer on mount.
  pendingRestore = setTimeout(() => {
    pendingRestore = null;
    if (version !== restoreVersion) return;
    void applyLock(target, version);
  }, 350);
};

// Enter the player's landscape lock and remember the portrait lock that was
// in use before it. On a later call while the player is still active (app
// resumed, PiP closed) it re-applies landscape without losing the saved lock.
export const lockPlayerOrientation = () => {
  cancelSystemOrientationRestore();
  if (playerActive) {
    ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE,
    ).catch((error) => {
      console.warn("[orientation] landscape relock failed", error);
    });
    return;
  }

  playerActive = true;
  previousPortraitLock = FALLBACK_LOCK;
  const version = ++playerLockVersion;

  // Send the landscape request at once. Reading the old lock first added a
  // native round trip before the turn, so the player showed in portrait while
  // it waited. The read goes out beside the request and only sets the lock
  // that is restored on exit; if it loses the race, portrait up is safe.
  ScreenOrientation.getOrientationLockAsync()
    .then((current) => {
      if (!playerActive || version !== playerLockVersion) return;
      previousPortraitLock = isPortraitLock(current) ? current : FALLBACK_LOCK;
    })
    .catch(() => {});

  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE)
    .then(() => {
      // A leave that happened while the lock was being applied wins.
      if (!playerActive || version !== playerLockVersion) {
        ScreenOrientation.lockAsync(previousPortraitLock).catch(() => {});
      }
    })
    .catch((error) => {
      console.warn("[orientation] landscape lock failed", error);
    });
};
