/**
 * Decides whether a hard block opens the full-screen gate now or waits for
 * the next app start.
 *
 * Only the startup update check may latch the block for this session, and only
 * while the launch gate is still open (before the splash screen ends). Any
 * check that runs later in the session keeps `launchBlocked` false and leaves
 * the saved block for the next app start, so the running UI is never replaced.
 */
export const nextLaunchBlocked = (input: {
  hardBlocked: boolean;
  wasLaunchBlocked: boolean;
  /** True for the check that runs while `startupCheckDone` is still false. */
  startupCheck: boolean;
  /** True until the splash has fully gone away. */
  gateOpen: boolean;
}): boolean => {
  if (!input.hardBlocked) return false;
  if (input.wasLaunchBlocked) return true;
  return input.startupCheck && input.gateOpen;
};
