# Privacy Policy

**Last updated: 10 December 2026**

Cue is an Android application that plays media you already have a source for.
This policy explains what the app does with information. It is short because the
app does very little with it.

## The short version

- There is no Cue account, no sign-up and no Cue server that stores your data.
- Your library, watch history, downloads, clips and notes stay on your device.
- The app does not contain analytics, advertising or tracking software.
- The app contacts two kinds of service: a public metadata service (TMDB) for
  posters and episode lists, and the sources you choose to play.

## What is stored on your device

The app keeps the following in its own private storage on your phone:

- Your library: bookmarks, playlists and the record of what you watched.
- Download records and the downloaded files themselves.
- Clips you create, highlight notes, and the still images made for their cards.
- Your settings, including the theme, playback preferences and whether Advanced
  search is on.
- The optional Advanced search model file, if you chose to download it.

None of this is copied to a Cue server. Removing the app removes this data,
except for files you exported or saved to shared storage yourself.

## What leaves your device

**Metadata lookups.** When you open or search for a title, the app sends the
title or identifier to TMDB (the public movie and TV database) to fetch the
poster, year, genres and episode list. Those requests carry the usual network
information, such as your IP address, as any web request does. They do not
include your library, your history or your clips.

**The sources you choose.** When you play or download, your device connects
directly to the peers described by that source. Those peers can see your IP
address, as they can in any peer-to-peer connection. Cue does not proxy or
record this traffic.

**Downloads you start deliberately.** If you choose to download the Advanced
search model, the app fetches that file from the address it was published at.
That request is a normal file download.

**Nothing else.** There is no analytics service, no crash reporting service, no
advertising identifier and no account system in the app.

## Advanced search

Advanced search is optional and off by default. When you turn it on, the app
downloads a small language model (about 80 MB) and runs it on your device. Your
search text is processed on the phone and is never sent anywhere for matching.
Turning the feature off deletes the model file and the search index it built.

## Children

The app is not directed at children. It has no age gate and no account, and it
does not collect personal information from anyone.

## Your choices

- You can clear the app's data at any time in Android settings, or by removing
  the app.
- You can delete downloads and clips inside the app.
- You can turn Advanced search off in Settings, which deletes its model file.
- You can use the app with no network connection for anything already
  downloaded.

## Security

The app stores its data inside its own private app storage, which other apps
cannot read on a normal Android device. No system is perfectly secure: a device
that is rooted, shared or lost may expose its files.

## Changes

If this policy changes, the new version is published at this address with a new
date. Because the app has no account, there is no other way to notify you.

## Contact

Questions about this policy: karume.dev+cue@gmail.com
