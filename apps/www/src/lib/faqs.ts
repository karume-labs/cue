export interface Faq {
  question: string;
  answer: string;
}

// Answers written to be checkable against the app, not aspirational. Shared
// with the landing page's JSON-LD, so the FAQ rich result and the visible copy
// cannot drift apart.
export const FAQS: Faq[] = [
  {
    question:
      "Why is there no website, and why do I have to download an app instead of getting it on the Play Store?",
    answer:
      "TL;DR: How much are you willing to pay for a subscription?\n\nA website looks easier, but it is much more expensive to run. Every person who watches a film through a site makes the site pay for the video bandwidth, and that bill grows with every viewer. A free site either shows ads, sells a subscription, or disappears. Cue moves that cost to your phone: each phone fetches its own bytes from the peers, so there is no central server bill. That is why Cue can stay free and have no ads. The app also has to be installed, and it is not on the Play Store yet. A store listing needs a review and a developer account. Until then, the APK from GitHub Releases is the way to get it. I am working on a desktop version for Windows and Linux. I will do a TV version after I buy my own TV, sometime not later than early 2028.",
  },
  {
    question: "Does Cue host or provide any films or shows?",
    answer:
      "No. Cue stores no media and serves no media. It is a player with a search: you type a title, Cue searches its built-in sources and lists what it finds, and it plays the result you pick. Every file Cue plays comes from those sources, not from us.",
  },
  {
    question: "Do I need to add my own sources?",
    answer:
      "No. Cue ships with its own search sources, so you can type a title and play a result right away. Adding a video file on your phone or your own media server in Settings is optional.",
  },
  {
    question: "Is there an account?",
    answer:
      "No. There is no sign-up, no login, and no Cue server between you and the file. Your library, history, downloads and moments live on your phone. Delete the app and they go with it.",
  },
  {
    question: "Is it free?",
    answer:
      "Yes. The app is free and has no ads. There is nothing to buy inside it and no subscription.",
  },
  {
    question: "Why does Cue ask for a TMDB key?",
    answer:
      "Posters, cast lists and episode lists come from TMDB, a public film database. Episodes that TMDB does not list for a season are filled from TVmaze, a free public TV database. Cue has no server of its own, so it uses your own free key instead of hiding a shared one inside the app. You make the key once at themoviedb.org, paste it into Cue during setup, and it is kept in encrypted storage on the phone.",
  },
  {
    question: "Does it work offline?",
    answer:
      "Yes for everything you already have: downloads, your library, history and moments play with no connection. Searching for something new needs the internet, because that is where the files are.",
  },
  {
    question: "Which phones does it run on?",
    answer:
      "Android, 64-bit. The APK names Android 7.0 as its minimum. Picture-in-picture needs Android 8.0. The APK is published on GitHub Releases. iOS is not built yet.",
  },
  {
    question: "Do you collect anything?",
    answer:
      "No analytics, no tracking, no account. A few things leave the phone, and only when they have to: the public metadata lookup (TMDB and TVmaze) for posters and episode lists, the built-in search sources Cue asks for results, the subtitle service that looks for a track in your language, and the peers that send the video you choose.",
  },
];
