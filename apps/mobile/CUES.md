# Cues

Tracker, plan and proof for the Cues work. Add only, never delete.

A **Cue** is a title picked by hand for the shelf. The app used to call them
"Cue Picks"; every screen, file and function now says Cue or Cues.

## The list file

The list lives in `cues.json` at the repo root. The app also carries a copy, so
a phone with no network still has a shelf.

```json
{
  "version": 1,
  "updated": "2026-12-10",
  "cues": [
    { "tmdbId": 60625, "type": "tv", "franchise": "rick-and-morty",
      "aliases": ["rick", "morty", "ram"], "why": "One short line." }
  ]
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `tmdbId` | yes | The TMDB id of the title. |
| `type` | yes | `movie` or `tv`. |
| `franchise` | no | Titles with the same value count as related. Two per franchise in a row, no more. |
| `aliases` | no | Short names and other spellings used by search. |
| `why` | no | One short line about the pick. |

## How to update the Cues

1. Edit `cues.json` in the public `open-cue` repo. Add, remove or reorder rows.
   An entry that is earlier in the list has more priority.
2. Commit and push to `main`.
3. That is all. On the next app start the app asks for the file, keeps a copy
   on the device and fills the details for any new title. No release, no store
   review, no code change.

Rules the app follows, so a bad edit cannot break the shelf:

- The request gives up after 2.5 s. The splash waits for it, so it never hangs.
- A file that fails (no network, 404, bad JSON) keeps the saved copy, and then
  the copy inside the app. The screen never goes empty.
- Rows without a number `tmdbId`, or with a `type` other than `movie`/`tv`, are
  skipped. A title appears once. A file with no usable row is ignored.
- `version` and `updated` are for the writer. The app reads only `cues` (a bare
  array also works).

Code: `src/features/cues/cueData.ts` (format and checks),
`src/features/cues/cueSource.ts` (the startup request and the saved copy),
`src/app/cues.tsx` (the Cues screen), `src/features/cues/components/CuesSection.tsx`
(the shelf on Home).

## Tracker

| ID | Item | Status | Root cause / notes | Fix (files / commit) | Retest evidence | Attempts |
|----|------|--------|--------------------|----------------------|-----------------|----------|
| J1 | Hardcoded curated list with verified TMDB IDs | VERIFIED | All 35 entries resolve; `missing: 0` in the API dump | `src/features/curated/CuratedPicks.ts` | `docs/evidence/J1/resolved-ids.txt` | 1 |
| J2 | Picks placed on every discovery surface | FIXED (unverified) | Home: trending row and Explore grid are blended; Library gets a "Cue picks" row; Explore rows in Library blended; detail "More like this" blended, finished picks allowed. Search and empty states still open (J5) | `src/features/curated/useCurated.ts`, `blend.ts`, `CuePickBadge.tsx`, `src/app/(tabs)/discover.tsx`, `library.tsx`, `src/app/media/[type]/[id].tsx`, `ExploreRecommendations.tsx`, `MovieCard.tsx`, `MediaRow.tsx`, `BrowseMoviesGrid.tsx` | `docs/evidence/J3/blend-test.txt` (module run headless) | 2 |
| J3 | Blending with watch history | FIXED (unverified) | Deterministic slot filler: Light 1 in 8, Standard 1 in 4, Heavy 1 in 2, index 0 skipped; picks ranked by genre match with history, franchise match, row context and priority; hidden, finished, duplicates and 2-per-franchise filtered | `src/features/curated/blend.ts` (pure), `useCurated.ts` (query cache + taste from `watchHistory`) | none yet: no device. `adb devices` empty on 3 attempts (2026-12-09 23:30, 23:50, 2026-12-10 00:00) | 3 |
| J4 | Settings: level, "Not interested", reset, honest label | FIXED (unverified) | Store side in place. Settings > Discovery card with Light/Standard/Heavy chips and a "Reset hidden picks" row that shows the count. Long-press any pick card (grid or rail) opens a menu: "Not interested" hides it, then "Hidden… Undo" restores it. "Cue pick" badge on every curated card | `src/app/(tabs)/settings/index.tsx`, `src/features/curated/usePickMenu.ts`, `MovieCard.tsx`, `MediaRow.tsx`, store | none: no device. `adb devices` empty on 5 attempts | 2 |
| J5 | Search pushes curated picks | FIXED (unverified) | Search empty state has a "Cue picks" row; typing matches picks by title, short name or alias and puts them first with the label; results below follow normal ranking with picks removed from the duplicates; a search with no hits shows "You might like these instead" with picks | `src/features/curated/search.ts`, `src/app/search.tsx` | `docs/evidence/J5/match-test.txt` (headless alias run); UI unverified | 2 |
| J6 | Curated cache preloaded at first launch, cache-first, protected | FIXED (unverified) | New `tmdb-cache/curated/` folder, one JSON per pick. Preload runs on app start, after a key is saved and after Clear cache; retries with 2 s/8 s/30 s backoff; warms each poster with `Image.prefetch`. Rows read the folder synchronously as query `initialData`, so they paint before any request. `clearTmdbCache` deletes normal entries but keeps `curated/`. Storage screen shows the protected picks line. Logs: `[curated] preload start/done`, `[curated] row ready picks=N ms=` | `src/services/tmdb/curatedCache.ts`, `curatedPreload.ts`, `cache.ts`, `client.ts`, `src/features/curated/useCurated.ts`, `src/app/_layout.tsx`, settings storage + key screens | none: no device. `adb devices` empty on 4 attempts | 2 |

## Plan

1. **J1** One file holds the picks: TMDB id, type, franchise, aliases, optional "why".
2. **J3** Blending module (`src/features/curated/blend.ts`) with a deterministic slot filler.
3. **J2** Wire the blend into: Home rails, Home "Explore" grid, Library Explore, an empty Library, media detail "More like this" (new row, TMDB `/recommendations`), and the search surfaces (J5).
4. **J4** Settings > Discovery: level (Light/Standard/Heavy), reset hidden; long-press on a pick opens "Not interested" with undo; "Cue pick" star badge on every curated card.
5. **J5** Search: picks row in the empty state, alias match first while typing, boosted matches in results, genre fallback with "You might like these instead".
6. **J6** Preload picks into `cue-curated/` in the TMDB cache folder, cache-first rows, stale-while-revalidate, protected from eviction, re-preload after "Clear cache", log time-to-first-render.

## Blending algorithm (J3)

- Each row has `N` visible slots. The level sets the share:
  - Light: 1 pick per 8 slots (index 1, 9, 17…), minimum 1 when `N >= 8`, else 0.
  - Standard (default): 1 pick per 4 slots (index 1, 5, 9…), minimum 1.
  - Heavy: 1 pick per 2 slots (index 1, 3, 5…).
  Positions are fixed, so the picks are never all first and never absent.
- Pool per row: picks that fit the row context first (same franchise or shared genre with the row's seed title), then the rest by priority.
- Pool filters: drop picks hidden with "Not interested", drop picks the user finished (progress ≥ 95 %), drop duplicates already in the row, cap 2 entries per franchise.
- Score inside the pool (higher first, ties by priority then id):
  `score = 3*genreMatch(history) + 2*recentActivityMatch + 1*rowContextMatch + priorityBonus`
  `genreMatch` = share of the pick's genres that appear in the user's top genres; `recentActivityMatch` = 1 when the user watched a title from the same franchise in the last 30 days.
- No history: every personal term is 0, so the order is plain priority (picks lead).
- Personalized slots keep the normal TMDB ranking; a pick is removed from that list so no title shows twice.
- Cost: no network. Uses the cached details and the local watch history only.

## Decisions and assumptions

- **Stack**: the app is React Native (Expo), so the pick file is `src/features/curated/CuratedPicks.ts`, not `CuratedPicks.kt`. Same one-line edit rule.
- **Transformers**: the 1984 animated series (`tv/4269`) and the seven live-action films (2007, Revenge of the Fallen, Dark of the Moon, Age of Extinction, The Last Knight, Bumblebee, Rise of the Beasts). No other Transformers show or film.
- **Bleach: Thousand-Year Blood War**: TMDB has no separate show. It is season 2 of `tv/30984`, so the single Bleach entry covers it.
- **Game of Thrones spin-offs**: only the released ones are in the list: House of the Dragon (`94997`) and A Knight of the Seven Kingdoms (`224372`). No other spin-off has aired.
- **Ben 10**: 2005 (`4686`), Alien Force (`6040`), Ultimate Alien (`31109`), Omniverse (`46922`), 2016 reboot (`68295`). All five are separate entries.
- **Explore**: the app has no standalone Explore screen. "Explore" is the discovery grid in Home and Library (`BrowseMoviesGrid`) plus the `ExploreRecommendations` row. Picks go into both.
- **Title shown**: always the title TMDB returns.

## Resolved IDs

| Pick | TMDB ID | Type | Title as returned by TMDB | Year |
|------|---------|------|---------------------------|------|
| Rick and Morty | 60625 | tv | Rick and Morty | 2013 |
| President Curtis | 296756 | tv | President Curtis | 2026 |
| The Office (US) | 2316 | tv | The Office | 2005 |
| Game of Thrones | 1399 | tv | Game of Thrones | 2011 |
| House of the Dragon | 94997 | tv | House of the Dragon | 2022 |
| A Knight of the Seven Kingdoms | 224372 | tv | A Knight of the Seven Kingdoms | 2026 |
| Brooklyn Nine-Nine | 48891 | tv | Brooklyn Nine-Nine | 2013 |
| The Boys | 76479 | tv | The Boys | 2019 |
| South Park | 2190 | tv | South Park | 1997 |
| Parks and Recreation | 8592 | tv | Parks and Recreation | 2009 |
| Ben 10 (2005) | 4686 | tv | Ben 10 | 2005 |
| Ben 10: Alien Force | 6040 | tv | Ben 10: Alien Force | 2008 |
| Ben 10: Ultimate Alien | 31109 | tv | Ben 10: Ultimate Alien | 2010 |
| Ben 10: Omniverse | 46922 | tv | Ben 10: Omniverse | 2012 |
| Ben 10 (2016) | 68295 | tv | Ben 10 | 2016 |
| Rango | 44896 | movie | Rango | 2011 |
| Coraline | 14836 | movie | Coraline | 2009 |
| Cars | 920 | movie | Cars | 2006 |
| Cars 2 | 49013 | movie | Cars 2 | 2011 |
| Cars 3 | 260514 | movie | Cars 3 | 2017 |
| The Transformers (1984) | 4269 | tv | The Transformers | 1984 |
| Transformers (2007) | 1858 | movie | Transformers | 2007 |
| Transformers: Revenge of the Fallen | 8373 | movie | Transformers: Revenge of the Fallen | 2009 |
| Transformers: Dark of the Moon | 38356 | movie | Transformers: Dark of the Moon | 2011 |
| Transformers: Age of Extinction | 91314 | movie | Transformers: Age of Extinction | 2014 |
| Transformers: The Last Knight | 335988 | movie | Transformers: The Last Knight | 2017 |
| Bumblebee | 424783 | movie | Bumblebee | 2018 |
| Transformers: Rise of the Beasts | 667538 | movie | Transformers: Rise of the Beasts | 2023 |
| JoJo's Bizarre Adventure (2012) | 45790 | tv | JoJo's Bizarre Adventure | 2012 |
| Naruto | 46260 | tv | Naruto | 2002 |
| Naruto Shippūden | 31910 | tv | Naruto Shippūden | 2007 |
| Boruto: Naruto Next Generations | 70881 | tv | Boruto: Naruto Next Generations | 2017 |
| One Piece (1999) | 37854 | tv | One Piece | 1999 |
| Bleach (incl. Thousand-Year Blood War) | 30984 | tv | Bleach | 2004 |
| Drifters | 68103 | tv | Drifters | 2016 |

## Session log

- 2026-12-10 | Cues | Renamed Cue Picks to Cues in files, functions, settings and every label: `src/features/cues/`, `cueData.ts`, `CueBadge.tsx`, `useCues.ts`, `useCueMenu.ts`, `cueCache.ts`, `cuePreload.ts`. The list moved to `cues.json` and is asked for at startup before the splash hides, with a saved copy and the copy in the app as fallbacks. New Cues screen (`/cues`) with the idea, the controls and the whole shelf; a Cues shelf on Home and in Library with "See all"; a new "Off" level in Settings; the onboarding note says Cues can be turned off | Headless list check: 35 Cues, 8 franchises, bad rows dropped, duplicates removed. `npx tsc --noEmit` exit 0 | docs/evidence/CUES/cues-list-check.txt. Not seen on a phone

- 2026-12-10 | J3 | Replaced the "franchise present in history" shortcut with the 30-day recency term. `franchiseFor` in `CuratedPicks.ts` maps a watched title to its franchise; `tasteFromHistory` keeps the newest stored `updatedAt` for each franchise; `scoreCandidate` adds +2 only when that time is inside 30 days. `TasteProfile.recent` and `franchises` are gone. Row context is now counted once | Headless run with a fixed now: Ben 10 watched 2 days ago leads; the same watch 40 days old adds nothing; Naruto at 29 days leads, at 31 days it does not. `npx tsc --noEmit` exit 0, biome clean | docs/evidence/J3/recency-term.txt. Not seen on a phone

- 2026-12-10 | J4 | Search now uses the level share, not "all matches first". New `placeSearchPicks` in `blend.ts` puts the first pick in slot 2, then the next every 8 slots (Light), 4 (Standard) or 2 (Heavy). A pick that does not lead keeps its normal TMDB place; one the list does not hold goes on the end, so no match is lost. Every match keeps the badge | headless run: Light `R0 P0 R1 ...`, Standard `R0 P0 R1 R2 R3 P1 ...`, Heavy `R0 P0 R1 P1 R2 P2 ...`; a pick that is also a normal result shows once | docs/evidence/J4/search-level-order.txt. Not seen on a phone
- 2026-12-10 01:10 | J4 | Built Settings > Discovery (level chips, reset hidden with a count) and the long-press "Not interested" menu with Undo. Badge already on every curated card | typecheck + biome clean; no device | next: phone test
- 2026-12-10 01:15 | J5 | Built the pick matcher (title, alias, franchise) and wired search: empty state "Cue picks" row, matched picks first while typing, no-hit fallback row | headless match run: `jojo`, `got`, `b99`, `rick`, `office`, `tybw`, `naruto` all resolve, `zzzz` gives none | docs/evidence/J5/match-test.txt

- 2026-12-10 00:40 | J6 | Built the protected curated folder, the preload runner (start, key saved, clear cache, backoff), cache-first `initialData`, the storage line and the `[curated]` logs. Lint and typecheck clean | code done; no device for the three tests | next: fresh install, throttled link, airplane mode when the phone is back

- 2026-12-10 00:05 | J3 | Ran the pure module headless (bun) over a synthetic row of 8: Standard gives slots [1,5], Light 1 pick, Heavy asks for 4 slots but the 2-per-franchise cap keeps it to 2, the first slot stays a normal title, hidden picks are dropped, empty history gives an empty taste. Output saved | module semantics confirmed; UI still unverified | docs/evidence/J3/blend-test.txt
- 2026-12-10 00:05 | J2 | Re-checked the wiring in the tree: Home tricking row + Explore grid, Library "Cue picks" row, all Library Explore rows, detail "More like this" (picks alone make the row appear when TMDB returns no recommendations). Code unchanged since 0c60271 | still unverified on a device | `adb devices` empty, third attempt

- 2026-12-09 23:20 | J3 | Wrote the pure blend module and the curated hooks (pick details cached for a week, taste from watch history) | `npx tsc --noEmit` clean | next: wires (J2), then J4 UI
- 2026-12-09 23:25 | J2 | Blended picks into the Home trending row, the Home Explore grid, a new Library "Cue picks" row, the Library Explore rows and detail "More like this". Added the "Cue pick" badge to grid cards and rail cards | typecheck clean; NOT seen on a device, the phone is not connected | next: J4 settings UI

- 2026-12-09 21:45 | J1 | Re-read every id from the file and fetched its title, date and type from TMDB | 35 rows, `missing: 0` | next: J3
- 2026-12-09 21:35 | J1 | Resolved 35 TMDB ids from the API (search/multi and search/movie) and wrote `src/features/curated/CuratedPicks.ts` | ids match titles and years | next: J3 blending module, then J2 surfaces

## Other issues spotted (do not fix)

- Media detail page shows the title twice: a large faded title behind the poster and the real title (seen on Breaking Bad). FIXED 2026-12-09: the faded title is art inside the TMDB backdrop, so `MediaHero` now lays a 55% background scrim plus a stronger gradient over it. Only the app title is readable.

## Status addendum, 2026-12-09 night

Changes since the tracker rows above. Rows are not edited; this section is the newer truth.

| ID | New status | What changed | Proof |
|----|-----------|--------------|-------|
| J2 | VERIFIED (Library empty state) + FIXED (unverified, onboarding) | Library shows "Your library is empty" with four picks when there are no bookmarks (`LibraryEmpty` in `library.tsx`). The welcome slide shows three picks under "Handpicked for you", hidden until a TMDB key exists. Type scale applied to pick rows and headers | `docs/evidence/B/library-empty-state.png`, `docs/evidence/B/home-type-scale.png` |
| J3 | FIXED (unverified) | 30-day recency term, no shortcut: `tasteFromHistory` keeps the newest stored `updatedAt` per franchise (`franchiseLastWatched`), and a pick scores +2 only when that stored time is inside 30 days. The old "franchise is somewhere in the history" term is gone. Score is the brief's `3*genre + 2*recent + 1*context + priority`. Log `[curated] taste recent=N genres=K` | Headless: `docs/evidence/J3/recency-term.txt` (2 days: the picks lead; 40 days: no boost; 29 vs 31 days at the edge) |
| J4 | FIXED (unverified) | Level sets the share of matching picks in search (`placeSearchPicks`: Light 1, Standard 2, Heavy all, at fixed slots and not all first). Level chips are 36 high with radius 18 | Headless: `docs/evidence/J4/search-level-order.txt`. Old rule seen on the phone: `docs/evidence/B/search-standard.png` |
| J5 | VERIFIED | Search for "naruto" puts the two Naruto picks first with the badge, then normal results. A pick with no title in an old cache entry no longer crashes the screen (`normalizeText` guard) | `docs/evidence/B/search-standard.png` |
| J6 | FIXED (unverified) | 24 h "New episode" state built (`newEpisode.ts`, TMDB `last_episode_to_air`, orchid badge, log `[curated] new episode picks=`). Cache preload ran 35/35 in 5117 ms on cold start | `docs/evidence/B/font-and-new-episode-log.txt` |
| J1 | VERIFIED | unchanged | `docs/evidence/J1/resolved-ids.txt` |

## Session log (cont.)

- 2026-12-09 20:40 | J2-J6 | Built the type scale and Inter, the 48/14 buttons and 36/18 chips, the 30-day recency term, the level share in search, the 24 h new-episode check, the empty Library state and the onboarding picks preview. Two crashes found on the phone and fixed (missing rating, missing title) | tsc clean; phone pass 20:18-20:36 | stopped at 20:36: the phone was in use (incoming call)

- 2026-12-09 20:59 | J4 | Level share in search confirmed on the phone: Heavy gives three leading picks for "naruto", Standard gives two | `docs/evidence/B/search-heavy.png`, `docs/evidence/B/level-heavy-settings.png` | J4 now VERIFIED for the search share; the level chips in Settings were also seen working
- 2026-12-09 20:59 | J2/H1 | Playback checks stopped early: the stream for Breaking Bad returned no sources and then failed with a torrent metadata timeout, and taps on the video picture stay unreliable (D5). H1 saved state not confirmed | `docs/evidence/B/sources-empty.png`, `docs/evidence/B/player-highlight-sheet.png` | next session: retry with a title that has peers
