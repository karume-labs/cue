# Theme switch timing

## What was slow

Measured on the POCO X8 Pro (debug build, Metro attached) by tapping the theme
button in Settings and reading the `[theme]` lines in `adb logcat`.

| Step | Time |
|---|---|
| Store write (`updateSettings`) | 9–26 ms |
| `Uniwind.setTheme` itself | 0–11 ms |
| Root layout body re-render | 12–40 ms after the tap |
| Tap → theme effect (`[theme] applied`) | **1520–2106 ms** |

The effect runs after the commit. So the 1.5–2 s was React committing and
painting a full re-render of the app. Each `updateSettings` re-rendered the root
layout, which re-created the navigator element, and the navigator then walked
every mounted screen (Home with its image rows, a detail screen behind it, the
tab bar, Settings). The colours only changed at the end of that walk.

## What changed

1. `src/lib/useThemeColors.ts`: the returned object is memoised on the resolved
   values, so the navigation theme is not rebuilt on every root render.
2. `src/app/(tabs)/settings/index.tsx`: the button calls `Uniwind.setTheme`
   and `updateSettings` in the same press, so the style switch and the state
   write land in one render instead of two.
3. `src/app/_layout.tsx`: the screen list is memoised, so a root re-render does
   not re-walk the navigator; the theme effect no longer calls `setTheme` a
   second time (it only logs the timing).
4. `src/app/(tabs)/_layout.tsx`: `freezeOnBlur: true`, so a tab that is off
   screen keeps its state but stops re-rendering. A theme switch then restyles
   the visible screen only.
5. `src/lib/themeTiming.ts`: records the press time so the `[theme]` log line
   reports the real switch time.

## Result

Same conditions as the "before" row (Home visited, a detail screen opened and
closed, Settings open):

| Run | Before | After |
|---|---|---|
| 1 | 1541 ms | 414 ms |
| 2 | 1988 ms | 441 ms |
| 3 | 1990 ms | 417 ms |
| 4 | 2106 ms | 414 ms |
| 5 | — | 416 ms |
| 6 | — | 437 ms |
| 7 | — | 421 ms |

About 4× faster, and the spread is gone (414–441 ms). The remaining time is
the restyle of the visible screen plus the Android night-mode change.

Logs: `switch-timings.txt`. Screenshots: `light-settings.png`,
`dark-settings.png`, `light-home.png`, `dark-home.png`,
`dark-home-after-switch.png` (Home after a switch, taken after the tab was
frozen and then focused again).

## Not checked

- The video capture of the flip is unreliable on this device (`screenrecord`
  drops frames), so the timing comes from the log line, not from video frames.
- The player screen was not opened in light theme.
