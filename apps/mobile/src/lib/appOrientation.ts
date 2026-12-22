import * as ScreenOrientation from "expo-screen-orientation";

// Return the window to the phone's own rotation setting after the player. With
// auto-rotate off the phone keeps its chosen rotation (portrait on a portrait
// phone); with auto-rotate on it follows the sensor again.
export const restoreSystemOrientation = () => {
  const apply = () =>
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT);

  apply().catch((error) => {
    console.warn("[orientation] system restore failed, using portrait", error);
    ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP,
    ).catch((fallbackError) => {
      console.warn("[orientation] portrait fallback failed", fallbackError);
    });
  });

  // A native pop or swipe-back can finish after the first call. Repeat once
  // the screen under the player has focus so the window is not left in the
  // player's landscape lock.
  setTimeout(() => {
    apply().catch(() => {});
  }, 350);
};
