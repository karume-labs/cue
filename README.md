# Cue

Cue is an Android player with built-in search sources: it finds torrents for
the titles you search, streams them while they download, keeps a local library
and history, downloads for offline viewing, keeps moments, and has an optional
on-device Advanced search.
There is no Cue account and no Cue server that holds your media.

<div align="center">
  <img src="thanos.gif" alt="Thanos GIF" width="358">
</div>

This repository is a bun workspace with two apps.

```
apps/
  mobile/   the Expo / React Native app (Android)
  www/      the static site: landing page, blog, legal pages
docs/       legal markdown (rendered by apps/www), design system, evidence
```

## Requirements

- Bun 1.4 or newer
- Android SDK and a device or emulator for the app
- Node is not required directly; bun runs every script

## Install once

```bash
bun install
```

`bunfig.toml` pins bun's hoisted linker. Metro resolves modules from a flat
tree, so an isolated install breaks `expo start`.

## The app

```bash
bun run dev        # Metro + dev client, from apps/mobile
bun run android    # prebuild and run on a device
bun run build:apk  # torrent daemon + release APK
```

The app lives in `apps/mobile`. Its `android/` and `ios/` folders are generated
by `expo prebuild` and are not committed.

## The site

```bash
bun run www        # astro dev on http://localhost:4321
bun run www:build  # static build into apps/www/dist
```

Pages: the landing page, `/blogs` and `/blogs/<slug>` from
`apps/www/src/content/blog`, and `/privacy`, `/terms`, `/copyright` rendered
from the markdown in `docs/`.

## Checks

```bash
bun run typecheck  # tsc for the app, astro check for the site
bun run lint       # biome
```

## License

Copyright (c) 2026 karume-labs.

This project is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0). See the [LICENSE](LICENSE) file for the full terms, including the restriction on AI training.
