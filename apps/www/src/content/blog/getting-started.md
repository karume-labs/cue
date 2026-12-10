---
title: "Getting started with Cue"
description: "Why I built Cue, what it actually is, how a torrent becomes a film on your phone, and why there is no Cue server that can be shut down."
date: 2026-12-10
readingTime: "7 min read"
---

## Why I built it

I watch a lot. Anime mostly, films when the evening is long enough. For years
the routine was the same: find a show on one site, find the next season on
another site, and lose the place where I stopped. Every few months the site I
used was gone and the routine started again somewhere else.

What I wanted was small: something on my own phone that plays what I point it
at, remembers my place, and does not ask me to belong to anything. There were
players that did part of it, and catalogues that did the other part and wanted
a subscription. Nothing was just the player.

So Cue is a player. It is not a shop, not a streaming catalogue, and not a
website. It is the app I wanted, and it is now on my phone.

## What Cue is, and what it is not

**Cue is** an Android app that takes a source you give it and plays it, with a
library, downloads, history, clips and a small handpicked shelf called Cues.

**Cue is not** a place that stores films. There is no Cue catalogue, no Cue
cloud, and no Cue account. The app ships empty. What appears in it is what you
bring.

That difference matters for everything below. When people say an app like this
"went down", they usually mean one of three things: the catalogue was shut
down, the servers could not pay their bills, or the store removed the app.
Cue has none of those parts.

## How it works

1. **You search for a title.** Cue asks a public metadata service (TMDB) for the
   poster, the year and the episode list. That is the only lookup Cue makes on
   its own.
2. **You pick a source.** Cue looks in public sources and lists what it finds
   for that title, grouped by episode and with the quality on each row. You tap
   one. A source is a description of a file and a list of peers who have it.
3. **The phone connects to those peers.** The bytes come straight from the
   people who have the file to your phone. Cue plays the video while the bytes
   arrive, so you can start within seconds. You can also let it download fully
   and watch later with no connection.
4. **The app remembers.** Where you stopped, what you watched, what you saved,
   what you clipped. That memory is a file on your phone.

Nothing in that list involves a Cue machine. That is the whole design.

## Why it will not be taken down

Not because of a promise. Because there is nothing to take down.

- **No media is hosted.** Cue serves no video files. You cannot point at a Cue
  server and ask it to stop serving a film, because no such server exists.
- **No catalogue to remove.** There is no index of titles on a Cue machine that
  a complaint could delete.
- **No accounts to close.** No username, no email, no sign-up. There is no
  database of users to shut.
- **The app keeps working offline.** Your downloads and your library are local
  files. They play with the network off, with this site down, and with the app
  removed from every store.
- **The code is public.** If a build ever stopped being published, the source
  is on GitHub and anyone can build another.

What *can* change is the sources themselves. A source can lose its peers, and
then that source stops working. That is normal for torrents, and it is not the
same thing as the app going down: Cue looks in several public sources, so the
same title usually still has others.

One honest caveat: Cue does depend on two public things — the metadata lookup
for posters and episode lists, and the sources you choose. If TMDB stopped
answering, posters and episode lists would be missing, but playback and
everything you already downloaded would keep working.

## Why it is not a website

A website is easier to try and much more expensive to run. Every person who
watches a film through a site makes the site pay for the bandwidth of that
film. For video that is the dominant cost, and it grows with every viewer. A
free site either shows ads, sells a subscription, or disappears.

Cue moves that cost to the phones. Each phone fetches its own bytes from the
peers, so there is no central bill that grows with the audience. This is why the
app can be free and stay free, and why I can keep it running without ads.

The trade is that the app must be installed. That is a real cost for you, and I
think it is the right trade for this kind of app.

**If people would rather pay for convenience**, a server-side version is
possible: a hosted catalogue, no sources to find, everything ready when you open
it. I am willing to build that, and paying users are the only way it makes
sense, because the bandwidth bill becomes real. It is not built today.

## How to start watching

1. **Install the app.** Download the APK from the
   [releases page](https://github.com/karume-lab/cue/releases/latest) and allow
   the install when Android asks. Android 7.0 or newer (the APK minimum), 64-bit;
   picture-in-picture needs Android 8.0.
2. **Open it and search.** Type a title. Posters and episode lists come from
   TMDB.
3. **Pick a source.** Tap the title, then choose a source. Higher seeds and a
   smaller file size are the usual signs of a good one.
4. **Press play.** The player starts while the file arrives. If the stream
   stutters, give it a few seconds or choose a smaller source.
5. **Download what you love.** Use Download instead of Play for anything you
   want on a plane, a bus, or with no signal. See
   [Saving storage on Cue](/blog/save-storage) before you fill the phone.
6. **Try the extras.** Clip a scene, save a highlight, and open the Cues shelf.
   [How the features came to be](/blog/features-and-how) explains them.

That is the whole start. No account, no email, no trial.
