import type { MediaType } from "@/types/movie";

// One source of truth for the curated picks. Add, remove or reorder an entry
// here and every surface follows: no other file needs to change.
//
// Order in this array is the priority order. `franchise` groups entries that
// must not appear more than twice in the same row. `aliases` feed search.

export interface CuratedPick {
  tmdbId: number;
  type: MediaType;
  /** Short line for the pick sheet; optional. */
  why?: string;
  /** Search aliases: short names, common spellings, other languages. */
  aliases?: string[];
  /** Entries with the same franchise are treated as related. */
  franchise?: string;
}

export const CURATED_PICKS: CuratedPick[] = [
  // --- Series -------------------------------------------------------------
  {
    tmdbId: 60625,
    type: "tv",
    franchise: "rick-and-morty",
    aliases: ["rick", "morty", "ram"],
    why: "The fastest joke rate on television.",
  },
  {
    tmdbId: 296756,
    type: "tv",
    franchise: "rick-and-morty",
    aliases: ["president curtis", "curtis"],
  },
  { tmdbId: 2316, type: "tv", aliases: ["the office us", "office", "dunder"] },
  { tmdbId: 1399, type: "tv", franchise: "got", aliases: ["got", "thrones"] },
  {
    tmdbId: 94997,
    type: "tv",
    franchise: "got",
    aliases: ["hotd", "dragon"],
  },
  {
    tmdbId: 224372,
    type: "tv",
    franchise: "got",
    aliases: ["knight of the seven kingdoms", "dunk and egg"],
  },
  { tmdbId: 48891, type: "tv", aliases: ["b99", "brooklyn 99"] },
  { tmdbId: 76479, type: "tv", aliases: ["the boys"] },
  { tmdbId: 2190, type: "tv", aliases: ["south park", "sp"] },
  { tmdbId: 8592, type: "tv", aliases: ["parks and rec", "pawnee"] },

  // Ben 10: the 2005 original and each follow-up as its own entry.
  { tmdbId: 4686, type: "tv", franchise: "ben-10", aliases: ["ben ten"] },
  {
    tmdbId: 6040,
    type: "tv",
    franchise: "ben-10",
    aliases: ["alien force"],
  },
  {
    tmdbId: 31109,
    type: "tv",
    franchise: "ben-10",
    aliases: ["ultimate alien"],
  },
  { tmdbId: 46922, type: "tv", franchise: "ben-10", aliases: ["omniverse"] },
  { tmdbId: 68295, type: "tv", franchise: "ben-10", aliases: ["ben 10 2016"] },

  // --- Films --------------------------------------------------------------
  { tmdbId: 44896, type: "movie", aliases: ["rango"] },
  { tmdbId: 14836, type: "movie", aliases: ["coraline"] },
  { tmdbId: 920, type: "movie", franchise: "cars", aliases: ["cars 1"] },
  { tmdbId: 49013, type: "movie", franchise: "cars", aliases: ["cars 2"] },
  { tmdbId: 260514, type: "movie", franchise: "cars", aliases: ["cars 3"] },

  // --- Transformers -------------------------------------------------------
  // Chosen: the 1984 animated series and the main live-action films (see
  // CURATED.md decisions). Not the wider franchise.
  {
    tmdbId: 4269,
    type: "tv",
    franchise: "transformers",
    aliases: ["g1", "transformers g1"],
  },
  { tmdbId: 1858, type: "movie", franchise: "transformers" },
  {
    tmdbId: 8373,
    type: "movie",
    franchise: "transformers",
    aliases: ["revenge of the fallen"],
  },
  {
    tmdbId: 38356,
    type: "movie",
    franchise: "transformers",
    aliases: ["dark of the moon"],
  },
  {
    tmdbId: 91314,
    type: "movie",
    franchise: "transformers",
    aliases: ["age of extinction"],
  },
  {
    tmdbId: 335988,
    type: "movie",
    franchise: "transformers",
    aliases: ["last knight"],
  },
  { tmdbId: 424783, type: "movie", franchise: "transformers" },
  {
    tmdbId: 667538,
    type: "movie",
    franchise: "transformers",
    aliases: ["rise of the beasts"],
  },

  // --- Anime --------------------------------------------------------------
  {
    tmdbId: 45790,
    type: "tv",
    franchise: "jojo",
    aliases: ["jojo", "jojos", "jjba"],
  },
  { tmdbId: 46260, type: "tv", franchise: "naruto", aliases: ["naruto"] },
  {
    tmdbId: 31910,
    type: "tv",
    franchise: "naruto",
    aliases: ["shippuden", "naruto shippuden"],
  },
  {
    tmdbId: 70881,
    type: "tv",
    franchise: "naruto",
    aliases: ["boruto"],
  },
  { tmdbId: 37854, type: "tv", franchise: "one-piece", aliases: ["op"] },
  // Bleach: Thousand-Year Blood War is season 2 of this TMDB entry, so the one
  // ID covers both (CURATED.md decisions).
  {
    tmdbId: 30984,
    type: "tv",
    aliases: ["tybw", "thousand year blood war"],
  },
  { tmdbId: 68103, type: "tv", aliases: ["drifters"] },
];

/** True when this pick is part of the listed set. */
export const curatedKey = (pick: CuratedPick) => `${pick.type}:${pick.tmdbId}`;
