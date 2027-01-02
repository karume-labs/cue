import { beforeEach, describe, expect, mock, test } from "bun:test";

const calls: string[] = [];
let canGoBack = () => true;

mock.module("@/lib/navigation", () => ({
  router: {
    canGoBack: () => canGoBack(),
    back: () => calls.push("back"),
    replace: (href: string) => calls.push(`replace:${href}`),
  },
}));

const { goBackFromOnboardingSettings } = await import(
  "@/features/onboarding/onboarding-settings-back"
);

describe("onboarding Settings back button", () => {
  beforeEach(() => {
    calls.length = 0;
    canGoBack = () => true;
  });

  test("returns to the onboarding step when there is history", () => {
    goBackFromOnboardingSettings();

    expect(calls).toEqual(["back"]);
  });

  test("falls back to onboarding when there is no history", () => {
    canGoBack = () => false;

    goBackFromOnboardingSettings();

    expect(calls).toEqual(["replace:/"]);
  });
});
