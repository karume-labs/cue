// Open bottom sheets and modals register a close action here, newest last. One
// hardware back press closes the top layer instead of leaving the screen. A
// screen with its own back handler (the player) asks this list first.
interface BackCloser {
  /** Returns false when the layer is locked and can not close yet. */
  close: () => boolean;
}

const closers: BackCloser[] = [];

/** Registers one open layer. Returns a function that removes it again. */
export const registerSheetCloser = (close: () => boolean): (() => void) => {
  const entry: BackCloser = { close };
  closers.push(entry);
  return () => {
    const index = closers.lastIndexOf(entry);
    if (index !== -1) closers.splice(index, 1);
  };
};

/**
 * Closes the top open sheet and removes it from the list at once, so a second
 * back press cannot close the same sheet twice. A locked sheet stays on the
 * list, so every back press is consumed while it needs a choice. Returns false
 * when no sheet is open, so the back press falls through to navigation.
 */
export const closeTopSheet = (): boolean => {
  const top = closers[closers.length - 1];
  if (!top) return false;
  if (top.close()) closers.pop();
  return true;
};
