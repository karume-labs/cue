---
title: "Every feature, and how it came to be"
description: "What Cue can do, in the order it was built: the player, the library, downloads, clips, Cues and Advanced search. Including why the small features exist."
date: 2026-12-10
readingTime: "6 min read"
---

Cue was built one annoyance at a time. This is the list of what exists, with
the reason each part earned its place.

## The player

The first version was a player and nothing else: open a source, watch it,
remember the position. Everything else in this app exists because that core
kept raising small problems.

- **Streams while it downloads**, so a film starts in seconds instead of after
  the whole file.
- **Keeps your place** per episode, not per show, because "resume season two"
  is useless if you were on episode seven.
- **Controls that stay out of the way**: tap a side to seek, tap the middle to
  pause, lock the screen controls when you hand the phone to a child.
- **Fit or fill**, because some films are wider than the screen and some should
  fill it.

## The library

Bookmarks, history and playlists came from a simple failure: I could not
remember what I had watched. It is one screen, it is local, and it never asks
you to sign in.

## Downloads

Downloads exist for the bus, the plane and the bad signal. The important part
is not that files are saved, but that the app shows you what each one costs, so
you can decide what to delete. The storage screen lists every download with its
size and lets you remove it in place.

## Clips

Clips were the first feature that was not about watching. I kept sending friends
one scene from a show, and every time I had to explain where it was.

So: play something, mark the **start**, let it run, mark the **end**, and Cue cuts
that range into a short video you can keep or share. The clip is cut on the
phone, from the file you already have.

The part that took the longest is the still on the card. A clip taken from a
fade, a dark scene or a white flash shows an empty rectangle. Cue samples
several moments inside the range you marked, scores each one on how much detail
it has and how far it is from black or white, and keeps the clearest. That is
why a clip card usually shows a face instead of a blur.

## Cues and highlights

Cues are Cue's own shelf: a short, opinionated row of titles worth watching,
sitting between your history and the rest of the app. You can set how often they
appear, from off to heavy, and hide any you are not interested in.

Highlights are the other side of the same idea. When you save a moment from a
player, it is kept as a highlight with its own note and its own still, so the
moments you liked are in one place instead of lost in a timeline. Clips and
highlights are grouped by the show or film they came from, so everything about
one title sits together.

## Advanced search

The last feature, and the only one that downloads something extra. Typing
"anime where the hero is a pirate" into a normal search box returns nothing,
because none of those words are in a title.

Advanced search fixes that with a small language model that runs on the phone.
It turns your sentence and every title it knows into numbers, then finds the
titles whose numbers are closest to yours. It is:

- **optional**: off unless you turn it on, with one clear question during setup;
- **local**: your typing never leaves the phone;
- **removable**: turning it off in Settings deletes the model and the index.

It is about 80 MB, which is why the guide on
[saving storage](/blog/save-storage) starts with it.

## What is not here

No ads. No account. No analytics. No recommendation feed that needs a server.
Every feature above works with the phone in airplane mode, except the two things
that need the network by definition: finding sources, and the metadata lookup
that draws a poster.
