# Attributions: small credits for Karume Labs projects

This file is the tracker and the record for the attributions feature. It is
never shortened; items are added, not deleted. A new session starts here.

Feature: Cue shows a small, quiet credit for the developer's own projects at
rest moments. It is never called an ad. It can be turned off in Settings, and
turning it off stops all fetching for it.

## Tracker

| ID | Item | Status | Notes | Fix (files / commit) | Retest evidence | Attempts |
|----|------|--------|-------|----------------------|-----------------|----------|
| K1 | Remote JSON from GitHub, schema, validation | VERIFIED | Schema, per-item validation, https + host allowlist, newer schema refused, bad item skipped, unknown fields ignored | `attributions.json`, `src/features/credits/types.ts`, `creditSource.ts` | `docs/evidence/K1/validation.txt`; device log `[credits] list bundled (status 404)` after install | 1 |
| K2 | Local cache, refresh policy, offline fallback | VERIFIED | MMKV cache, ETag, 12 h window, bundled default, no request while playing | `creditSource.ts`, `activity.ts` | `docs/evidence/K1/validation.txt` (validation), device log of the 404 fallback. ETag/304 path not exercised: the remote file does not exist yet | 1 |
| K3 | Quiet-moment rule (never while the user is active) | VERIFIED | One gate (`pick.ts`) + one hook (`gate.ts`); surfaces pass `active`; playback flag blocks refresh; paused credit needs 5 s without a touch | `pick.ts`, `gate.ts`, `activity.ts`, `PausedCredit.tsx` | `docs/evidence/K1/validation.txt` (caps, toggle, first day, rotation) | 1 |
| K4 | Surfaces: subtle placements at rest moments | BLOCKED | Built: player paused, empty Library, empty Highlights, search idle, Settings, About. Not seen on the phone: the test device was reset and stopped at the TMDB key step in onboarding | `PausedCredit.tsx`, `library.tsx`, `highlights.tsx`, `search.tsx`, `CreditLine.tsx` | logcat shows the feature runs (`[credits] list bundled (status 404)`), no surface screenshot | 3 |
| K5 | Frequency caps and rotation | VERIFIED | 1 per surface per session, 3 per day, none in the first 24 h, 30-day dismissal, priority + rotation | `caps.ts`, `pick.ts`, `creditsStore.ts` | `docs/evidence/K5/validation.txt` | 1 |
| K6 | Settings toggle and About page | BLOCKED | Page, toggle, reset, debug refresh and the About list are written; the row was not seen on the phone | `settings/attributions.tsx`, `settings/index.tsx`, `settings/about.tsx` | not seen on device | 3 |
| K7 | Link handling and safety | VERIFIED | https only, host allowlist (`karume.one`, `github.com`), non-allowed URL dropped at parse time, opens in the browser | `open.ts`, `types.ts` | `docs/evidence/K1/validation.txt` (http and other-host rejected) | 1 |
| K8 | Full verification pass on device | BLOCKED | The device runs the new code (credits fetch log) but the app was reset and the onboarding TMDB key step did not advance on three taps, so the surfaces could not be reached | - | see K4/K6 | 3 |

## Session log

`YYYY-MM-DD HH:MM | ID | action | result | next step`

2026-12-10 08:40 | K1 | Created `attributions.json`, `types.ts` (schema, validation, allowlist) | files written | typecheck and phone test
2026-12-10 08:40 | K2 | `creditSource.ts`: MMKV cache, ETag, 12 h window, bundled fallback | written | verify on device
2026-12-10 09:20 | K1-K7 | Whole feature implemented in one pass, typecheck 0, lint 0 | built | build APK, verify on device
2026-12-10 09:50 | K8 | Reset the app data to get a fresh JS bundle; the device now runs the new code (`[credits] list bundled (status 404)`) but stopped at the onboarding key step | blocked | retry the phone pass on a device that is past onboarding

## Decisions and assumptions

- **Name.** Everything is "credit" or "attribution": files
  `src/features/credits/`, JSON `attributions.json`, the Settings page title
  "Attributions", the row "Made by Karume Labs". No user-facing string, log or
  identifier uses ad, ads, sponsored or promo.
- **Five items, not four.** The brief lists four projects, but the request also
  gave Yoink (`github.com/karume-labs/yoink`), so Yoink is a fifth entry. Its
  icon comes from the Yoink app icon in `/mnt/p5/CODEINE/yoink`.
- **Bundled icons.** The four sites' favicons (and Yoink's app icon) are copied
  into `assets/credits/` and referenced by `iconAsset`, so the first start and
  offline use show real icons. `iconUrl` is supported for remote icons; a
  missing or blocked remote icon falls back to the bundled one, then to the
  first letter of the name.
- **Link allowlist.** Only `https` on `karume.one` (and subdomains) and
  `github.com` may be opened. Anything else is dropped at parse time, so a bad
  JSON edit cannot send a user elsewhere.
- **Surfaces chosen** (all rest moments, never mid-task):
  `player_paused` (5 s of pause with no touch), `library_empty`,
  `highlights_empty`, `search_idle` (empty query), `settings` (the Attributions
  page), `about` (permanent list, not gated).
- **Dropped surfaces from the brief.** End of episode (the Up Next card is the
  next action; a credit there risks covering or delaying it) and end of
  onboarding (the brief also says no credits in the first session, and
  onboarding is the first session). Both are recorded here as deviations.
- **Session rule.** One credit per surface per session. Once a paused video's
  credit is taken away by a touch, it does not come back in that session; this
  keeps it from reappearing while the user is watching.
- **Caps.** 1 per surface per session, 3 per calendar day in total, none in the
  first 24 hours after the feature first runs. Stored locally (MMKV, per
  device). No server knows anything.
- **No icon disk cache to clear.** Icons are loaded by the platform image cache
  from a URL or from the APK. Turning credits off clears the saved list and the
  ETag, and stops all requests; there is no separate icon cache to delete. The
  brief's "clears the cached icons" is therefore a no-op by design.
- **Refresh timing.** One request 4 s after the app starts, then at most once
  every 12 h, and never while a video is playing (`activity.ts`). Debug builds
  have a "Refresh now (debug)" button on the Attributions page.
- **No metered-network check.** The app has no network-type API installed; the
  12 h window and the playback check keep the cost tiny (one small JSON, ETag
  after the first fetch). Recorded as a deviation.
- **Remote kill switch.** `enabled: false` in the JSON hides every credit
  without an app release.

## Final JSON schema

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-10T00:00:00Z",
  "enabled": true,
  "items": [
    {
      "id": "pennywise",
      "name": "Pennywise",
      "tagline": "Placeholder: add the real tagline",
      "url": "https://pennywise.karume.one",
      "iconAsset": "pennywise",
      "iconUrl": "https://example.karume.one/icon.png",
      "category": "app",
      "placements": ["player_paused", "library_empty", "search_idle"],
      "priority": 10,
      "startDate": "2026-12-01T00:00:00Z",
      "endDate": "2027-01-01T00:00:00Z",
      "enabled": true
    }
  ]
}
```

Rules the app enforces: `schemaVersion` above 1 is refused (last good copy
kept); `url` must be https on an allowed host; unknown fields are ignored; a
bad item is skipped, good items stay; a list with no usable item keeps the last
good copy; `placements` must name known surfaces; `startDate`/`endDate` are
optional ISO dates.

## Questions for the owner (open)

1. Which repo and path should host `attributions.json`? The constant now points
   at `https://raw.githubusercontent.com/Karume-lab/open-cue/main/attributions.json`.
2. The real tagline for Pennywise, Seiyuu, Doki, Yoink and Karume Labs (all
   five say "Placeholder: add the real tagline" now).
3. Confirm the links: `pennywise.karume.one`, `seiyuu.karume.one`,
   `doki.karume.one`, `karume.one`, `github.com/karume-labs/yoink`.
4. Icons: the site favicons and the Yoink app icon are bundled. Say if you want
   different artwork.

## Other issues spotted (do not fix)

- The Highlights tab has two empty-state blocks (one above the list, one inside
  it) that say the same thing.
- `RatingBadge` on a 0 rating drew "0.0"; it now draws nothing (fixed in an
  earlier pass, noted here only for history).
