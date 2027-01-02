import { router as expoRouter } from "expo-router";

// One navigation action at a time. A screen stays tappable while it slides
// away, so a second tap on a card or header pushes the same screen again and
// leaves extra copies on the stack. The root Stack releases the lock on
// `transitionEnd`; the fallback covers routes that switch with no transition,
// such as a tab change.
const LOCK_FALLBACK_MS = 900;

let locked = false;
let unlockTimer: ReturnType<typeof setTimeout> | null = null;

export const releaseNavigationLock = () => {
  locked = false;
  if (unlockTimer) {
    clearTimeout(unlockTimer);
    unlockTimer = null;
  }
};

/** Hardware back closes the top screen at once, even during a push transition. */
export const hardwareBack = () => {
  releaseNavigationLock();
  expoRouter.back();
};

const guard = (navigate: () => void) => {
  if (locked) return;
  locked = true;
  unlockTimer = setTimeout(releaseNavigationLock, LOCK_FALLBACK_MS);
  navigate();
};

export const router: typeof expoRouter = {
  ...expoRouter,
  push: (href, options) => guard(() => expoRouter.push(href, options)),
  replace: (href, options) => guard(() => expoRouter.replace(href, options)),
  navigate: (href, options) => guard(() => expoRouter.navigate(href, options)),
  back: () => guard(() => expoRouter.back()),
  dismiss: (count) => guard(() => expoRouter.dismiss(count)),
  dismissTo: (href, options) =>
    guard(() => expoRouter.dismissTo(href, options)),
  dismissAll: () => guard(() => expoRouter.dismissAll()),
  // Expo Router replaces its router methods after the first render, so these
  // have to look them up at call time instead of copying the startup stubs.
  canDismiss: () => expoRouter.canDismiss(),
  canGoBack: () => expoRouter.canGoBack(),
  prefetch: (href, options) => expoRouter.prefetch(href, options),
  reload: () => expoRouter.reload(),
  setParams: (params) => expoRouter.setParams(params),
  setTransitionMode: (mode) => expoRouter.setTransitionMode(mode),
};
