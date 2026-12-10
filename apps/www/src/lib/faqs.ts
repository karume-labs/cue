export interface Faq {
  question: string;
  answer: string;
}

// Answers written to be checkable against the app, not aspirational. Shared
// with the landing page's JSON-LD, so the FAQ rich result and the visible copy
// cannot drift apart.
export const FAQS: Faq[] = [
  {
    question: "Does Cue host or provide any films or shows?",
    answer:
      "No. Cue stores no media and serves no media. It is a player: you give it a source - a torrent link or a magnet link you already have - and it plays that. Everything Cue shows you, you brought.",
  },
  {
    question: "Is there an account?",
    answer:
      "No. There is no sign-up, no login, and no Cue server between you and the file. Your library, history, downloads and clips live on your phone. Delete the app and they go with it.",
  },
  {
    question: "Is it free?",
    answer:
      "Yes. The app is free and has no ads. The only optional network cost is the Advanced search model, about 80 MB, which you choose to download or not.",
  },
  {
    question: "Does it work offline?",
    answer:
      "Yes for everything you already have: downloads, your library, history and clips play with no connection. Finding new sources needs the internet, because that is where the sources are.",
  },
  {
    question: "Which phones does it run on?",
    answer:
      "Android, 64-bit, Android 10 or newer. The APK is published on GitHub Releases. iOS is not built yet.",
  },
  {
    question: "Do you collect anything?",
    answer:
      "No analytics, no tracking, no account. The only thing that leaves the phone is the public metadata lookup (TMDB) needed to show a poster and an episode list, and whatever your source needs to connect.",
  },
];
