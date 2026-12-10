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
      "No. Cue stores no media and serves no media. It is a player with a search: you type a title, it lists the sources it finds in public trackers for that title, and it plays the one you pick. Every file Cue plays comes from those sources, not from us.",
  },
  {
    question: "Is there an account?",
    answer:
      "No. There is no sign-up, no login, and no Cue server between you and the file. Your library, history, downloads and clips live on your phone. Delete the app and they go with it.",
  },
  {
    question: "Is it free?",
    answer:
      "Yes. The app is free and has no ads. There is nothing to buy inside it and no subscription.",
  },
  {
    question: "Why does Cue ask for a TMDB key?",
    answer:
      "Posters, cast lists and episode lists come from TMDB, a public film database. Cue has no server of its own, so it uses your own free key instead of hiding a shared one inside the app. You make the key once at themoviedb.org, paste it into Cue during setup, and it is kept in encrypted storage on the phone.",
  },
  {
    question: "Does it work offline?",
    answer:
      "Yes for everything you already have: downloads, your library, history and clips play with no connection. Finding new sources needs the internet, because that is where the sources are.",
  },
  {
    question: "Which phones does it run on?",
    answer:
      "Android, 64-bit. The APK names Android 7.0 as its minimum. Picture-in-picture needs Android 8.0. The APK is published on GitHub Releases. iOS is not built yet.",
  },
  {
    question: "Do you collect anything?",
    answer:
      "No analytics, no tracking, no account. Three things leave the phone, and only when they have to: the public metadata lookup (TMDB) for posters and episode lists, the subtitle service that looks for a track in your language, and whatever your source needs to connect.",
  },
];
