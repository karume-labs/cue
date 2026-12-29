import { router as expoRouter } from "expo-router";
import { destinationForRoute } from "@/lib/navigation-destination";
import { notifyBack, notifyOpening } from "@/lib/navigation-toast";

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

const announce = (href: unknown) => {
  const destination = destinationForRoute(href);
  if (destination) notifyOpening(destination);
};

export const router: typeof expoRouter = {
  ...expoRouter,
  push: (href, options) =>
    guard(() => {
      announce(href);
      expoRouter.push(href, options);
    }),
  replace: (href, options) =>
    guard(() => {
      announce(href);
      expoRouter.replace(href, options);
    }),
  navigate: (href, options) =>
    guard(() => {
      announce(href);
      expoRouter.navigate(href, options);
    }),
  back: () =>
    guard(() => {
      notifyBack();
      expoRouter.back();
    }),
  dismiss: (count) => guard(() => expoRouter.dismiss(count)),
  dismissTo: (href, options) =>
    guard(() => expoRouter.dismissTo(href, options)),
  dismissAll: () => guard(() => expoRouter.dismissAll()),
};
