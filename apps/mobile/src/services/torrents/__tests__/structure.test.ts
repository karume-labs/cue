import { describe, expect, test } from "bun:test";
import { episodeLabel, structureTorrents } from "@/services/torrents/structure";
import type { Movie, MovieTorrent } from "@/types/movie";

// A telenovela release name has no SxxExx token. The episode is written with
// a Portuguese or Spanish word: "Capitulo", "Capítulo" or its HTML entity.
const show = {
  id: "tv:9823",
  mediaType: "tv",
  tmdbId: 9823,
  title: "Carrossel",
  year: 2012,
  numberOfSeasons: 1,
  torrents: [],
} as Movie;

const torrent = (name: string): MovieTorrent => ({
  url: "",
  magnet: `magnet:?xt=urn:btih:${"a".repeat(40)}&dn=${encodeURIComponent(name)}`,
  hash: "a".repeat(40),
  quality: "Unknown",
  type: "video",
  seeds: 1,
  peers: 0,
  size: "",
  size_bytes: 0,
  date_uploaded: "",
  date_uploaded_unix: 0,
});

const structured = (name: string): MovieTorrent =>
  structureTorrents([torrent(name)], show)[0] as MovieTorrent;

describe("episode words in Portuguese and Spanish names", () => {
  test("Capitulo numbers the episode and pads it", () => {
    const row = structured("Carrossel - Capitulo 001 - A festa");
    expect(row.kind).toBe("episode");
    expect(row.season).toBe(1);
    expect(row.episode).toBe(1);
    expect(row.label).toBe("S01E01");
    expect(episodeLabel(row)).toBe("S01E01");
  });

  test("the accented Capítulo form works the same", () => {
    const row = structured("Carrossel - Capítulo 12");
    expect(row.kind).toBe("episode");
    expect(row.season).toBe(1);
    expect(row.episode).toBe(12);
    expect(row.label).toBe("S01E12");
  });

  test("the HTML entity form in a release name works the same", () => {
    const row = structured("Carrossel - Cap&iacute;tulo 02");
    expect(row.kind).toBe("episode");
    expect(row.season).toBe(1);
    expect(row.episode).toBe(2);
    expect(row.label).toBe("S01E02");
  });

  test("Episodio and its entity form use the same rule", () => {
    const plain = structured("Carrossel - Episodio 7");
    const entity = structured("Carrossel - Epis&oacute;dio 8");
    expect(plain).toMatchObject({ kind: "episode", season: 1, episode: 7 });
    expect(entity).toMatchObject({ kind: "episode", season: 1, episode: 8 });
  });
});
