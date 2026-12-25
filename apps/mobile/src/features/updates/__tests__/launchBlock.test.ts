import { describe, expect, test } from "bun:test";
import { nextLaunchBlocked } from "../launchBlock";

describe("nextLaunchBlocked", () => {
  test("a block found during the startup check opens the gate now", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: true,
        gateOpen: true,
      }),
    ).toBe(true);
  });

  test("a block found mid-session waits for the next app start", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: false,
        gateOpen: false,
      }),
    ).toBe(false);
    // Even if a later check fires before the splash fully finishes, it is not
    // the startup check and must not open the gate.
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: false,
        gateOpen: true,
      }),
    ).toBe(false);
  });

  test("a startup check that resolves after the splash never opens the gate", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: false,
        startupCheck: true,
        gateOpen: false,
      }),
    ).toBe(false);
  });

  test("an open launch block stays open and a cleared block closes it", () => {
    expect(
      nextLaunchBlocked({
        hardBlocked: true,
        wasLaunchBlocked: true,
        startupCheck: false,
        gateOpen: false,
      }),
    ).toBe(true);
    expect(
      nextLaunchBlocked({
        hardBlocked: false,
        wasLaunchBlocked: true,
        startupCheck: false,
        gateOpen: false,
      }),
    ).toBe(false);
  });
});
