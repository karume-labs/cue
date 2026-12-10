// Shared time of the last theme button press. The theme effect in the root
// layout and the Settings buttons both import this, so the `[theme]` log line
// can say how long the switch took from the press. Kept in its own module so
// the layout's side effects are not pulled into the Settings screen.
let tapAt = 0;

export const markThemeTap = (): void => {
  tapAt = Date.now();
};

export const themeTapAt = (): number => tapAt;
