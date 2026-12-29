import { describe, expect, test } from "bun:test";
import {
  nextLaunchBlocked,
  nextLaunchPrompt,
} from "@/features/updates/launch-block";

describe("nextLaunchPrompt", () => {
  test("a startup check opens the prompt while the splash is up", () => {
    expect(
      nextLaunchPrompt({
        promptable: true,
        wasLaunchPrompt: false,
        startupCheck: true,
      }),
    ).toBe(true);
  });

  test("a later check never opens the prompt", () => {
    expect(
      nextLaunchPrompt({
        promptable: true,
        wasLaunchPrompt: false,
        startupCheck: false,
      }),
    ).toBe(false);
  });

  test("an open prompt stays open after the splash", () => {
    expect(
      nextLaunchPrompt({
        promptable: true,
        wasLaunchPrompt: true,
        startupCheck: false,
      }),
    ).toBe(true);
    expect(
      nextLaunchPrompt({
        promptable: false,
        wasLaunchPrompt: true,
        startupCheck: false,
      }),
    ).toBe(false);
  });
});

describe("nextLaunchBlocked", () => {
  test("a block found during the startup check opens the gate now", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: true,
      }),
    ).toBe(true);
  });

  test("a block found mid-session waits for the next app start", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: false,
      }),
    ).toBe(false);
  });

  test("an open launch block stays open and a cleared block closes it", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: true,
        startupCheck: false,
      }),
    ).toBe(true);
    expect(
      nextLaunchBlocked({
        hardBlocked: false,
        wasLaunchBlocked: true,
        startupCheck: false,
      }),
    ).toBe(false);
  });
});
