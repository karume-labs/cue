// Open bottom sheets register a close action here, newest last. One hardware
// back press closes the top sheet instead of leaving the screen. A screen with
// its own back handler (the player) asks this list first.
interface SheetCloser {
  close: () => void;
}

const closers: SheetCloser[] = [];

/** Registers one open sheet. Returns a function that removes it again. */
export const registerSheetCloser = (close: () => void): (() => void) => {
  const entry: SheetCloser = { close };
  closers.push(entry);
  return () => {
    const index = closers.lastIndexOf(entry);
    if (index !== -1) closers.splice(index, 1);
  };
};

/**
 * Closes the top open sheet and removes it from the list at once, so a second
 * back press cannot close the same sheet twice. Returns false when no sheet is
 * open, so the back press falls through to normal navigation.
 */
export const closeTopSheet = (): boolean => {
  const top = closers.pop();
  if (!top) return false;
  top.close();
  return true;
};
