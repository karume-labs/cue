Settings chips, POCO X8 Pro, 2026-12-10.

Cause: the chips were not dead. The store update worked, but the whole app
re-rendered on it, so the screen froze for about three seconds and taps made
during the freeze looked ignored. Home subscribed to the whole store
(useAppStore() with no selector), so every theme tap re-rendered the Home grid,
the Cues rows and the images.

Fix: those screens now subscribe to one field each (downloads, bookmarks,
watchHistory, settings).

Timing, same phone, screenshots every ~0.44 s after the Theme tap:
  before: theme visible at frame 9 (~3.5 s), root render to effect 1.6 s
  after:  theme visible at frame 3 (~1.0 s), root render to effect 234 ms

Screenshots:
  light-fit.png   Light theme, Video fit = Fit
  dark-fit.png    Dark theme, Video fit = Fit
  dark-fill.png   Dark theme, Video fit = Fill
  light-fill.png  Light theme, Video fit = Fill

Log: [theme] applied dark, [theme] applied light.

tsc 0, biome lint 0.
