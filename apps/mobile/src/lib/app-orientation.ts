import * as ScreenOrientation from "expo-screen-orientation";

// The app rotates freely outside the player: every screen uses the current
// window width and reflows live. The player still locks to landscape while it
// is open, then hands the window back to the system rotation setting.

// One pending delayed restore. A new player calls the cancel function before
// it locks landscape, so an old exit can never unlock the new player.
let pendingRestore: ReturnType<typeof setTimeout> | null = null;
let restoreVersion = 0;
let playerLockVersion = 0;
let playerActive = false;

// Follow the device rotation setting. This is also what the app returns to
// when the player closes, so rotation stays enabled on every screen.
const FREE_LOCK = ScreenOrientation.OrientationLock.DEFAULT;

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
    ScreenOrientation.unlockAsync().catch((fallbackError) => {
      console.warn("[orientation] fallback unlock failed", fallbackError);
    });
  });

// Return the window to the system rotation setting after the player.
export const restoreSystemOrientation = () => {
  cancelSystemOrientationRestore();
  playerActive = false;
  playerLockVersion += 1;
  const version = restoreVersion;

  void applyLock(FREE_LOCK, version);

  // A native pop or swipe-back can finish after the first call. Repeat once
  // the screen under the player has focus so the window is not left in the
  // player's landscape lock. A new player cancels this timer on mount.
  pendingRestore = setTimeout(() => {
    pendingRestore = null;
    if (version !== restoreVersion) return;
    void applyLock(FREE_LOCK, version);
  }, 350);
};

// Enter the player's landscape lock. On a later call while the player is
// still active (app resumed, PiP closed) it re-applies landscape.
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
  const version = ++playerLockVersion;

  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE)
    .then(() => {
      // A leave that happened while the lock was being applied wins.
      if (!playerActive || version !== playerLockVersion) {
        ScreenOrientation.lockAsync(FREE_LOCK).catch(() => {});
      }
    })
    .catch((error) => {
      console.warn("[orientation] landscape lock failed", error);
    });
};
