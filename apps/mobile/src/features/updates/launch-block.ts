// A launch gate stays open while its condition is still true. A later check
// may keep an open gate open, but only the startup check can open it.
const staysOpenAtLaunch = (
  active: boolean,
  wasActive: boolean,
  startupCheck: boolean,
): boolean => active && (wasActive || startupCheck);

/**
 * Decides whether the launch update prompt opens now. It only opens for the
 * startup check while the splash is still up, so later checks never interrupt
 * a running screen.
 */
export const nextLaunchPrompt = (input: {
  /** A newer, optional update exists and the user did not skip or snooze it. */
  promptable: boolean;
  wasLaunchPrompt: boolean;
  /** True for the check that runs while `startupCheckDone` is still false. */
  startupCheck: boolean;
}): boolean =>
  staysOpenAtLaunch(
    input.promptable,
    input.wasLaunchPrompt,
    input.startupCheck,
  );

/**
 * Decides whether a hard block opens the full-screen gate now or waits for
 * the next app start. Only the startup check may open it; any check that runs
 * later keeps `launchBlocked` false and leaves the saved block for the next
 * app start, so the running UI is never replaced.
 */
export const nextLaunchBlocked = (input: {
  hardBlocked: boolean;
  wasLaunchBlocked: boolean;
  /** True for the check that runs while `startupCheckDone` is still false. */
  startupCheck: boolean;
}): boolean =>
  staysOpenAtLaunch(
    input.hardBlocked,
    input.wasLaunchBlocked,
    input.startupCheck,
  );
