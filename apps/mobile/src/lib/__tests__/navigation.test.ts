import { describe, expect, mock, test } from "bun:test";

const unavailableBeforeRender =
  "The imperative router is unavailable before the first render has finished.";

const expoRouter: { canGoBack: () => boolean } & Record<string, unknown> = {
  push: () => {},
  replace: () => {},
  navigate: () => {},
  back: () => {},
  dismiss: () => {},
  dismissTo: () => {},
  dismissAll: () => {},
  canDismiss: () => false,
  canGoBack: () => {
    throw new Error(unavailableBeforeRender);
  },
  prefetch: () => {},
  reload: () => {},
  setParams: () => {},
  setTransitionMode: () => {},
};

mock.module("expo-router", () => ({ router: expoRouter }));

const { router } = await import("@/lib/navigation");

describe("navigation router", () => {
  test("onboarding Settings Back reads canGoBack after the first render", () => {
    // Expo Router replaces its startup stubs after the first render.
    expoRouter.canGoBack = () => true;
    expect(() => router.canGoBack()).not.toThrow();
    expect(router.canGoBack()).toBe(true);

    expoRouter.canGoBack = () => false;
    expect(router.canGoBack()).toBe(false);
  });
});
