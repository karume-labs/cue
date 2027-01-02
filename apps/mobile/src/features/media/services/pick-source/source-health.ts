import type { MovieTorrent } from "@/types/movie";

export type SourceHealthLevel = "excellent" | "good" | "fair" | "weak" | "dead";

export interface SourceHealth {
  score: number;
  level: SourceHealthLevel;
  label: string;
}

const HEALTH_LABELS: Record<SourceHealthLevel, string> = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  weak: "Weak",
  dead: "Dead",
};

const levelFor = (score: number): SourceHealthLevel => {
  if (score >= 80) return "excellent";
  if (score >= 60) return "good";
  if (score >= 40) return "fair";
  if (score >= 20) return "weak";
  return "dead";
};

// A source is healthy when its swarm can deliver bytes, with extra credit for
// trusted uploads and community signals. Dead sources always score zero.
export const evaluateSourceHealth = (torrent: MovieTorrent): SourceHealth => {
  const seeds = Math.max(0, torrent.seeds ?? 0);
  if (seeds <= 0) {
    return { score: 0, level: "dead", label: HEALTH_LABELS.dead };
  }
  const peers = Math.max(0, torrent.peers ?? 0);
  const downloads = Math.max(0, torrent.downloads ?? 0);
  const comments = Math.max(0, torrent.comments ?? 0);

  let score = 15 + Math.min(60, Math.round(Math.log2(seeds + 1) * 10));
  score += Math.min(8, Math.round(Math.log2(peers + 1) * 2));
  if (torrent.trusted) score += 10;
  if (torrent.uploader) score += 2;
  if (downloads > 0) {
    score += Math.min(8, Math.round(Math.log10(downloads + 1) * 4));
  }
  score += Math.min(5, comments);

  const capped = Math.min(100, score);
  const level = levelFor(capped);
  return { score: capped, level, label: HEALTH_LABELS[level] };
};

export const compareSourceHealth = (
  a: MovieTorrent,
  b: MovieTorrent,
): number => {
  const scoreDiff =
    evaluateSourceHealth(b).score - evaluateSourceHealth(a).score;
  if (scoreDiff !== 0) return scoreDiff;
  const seedDiff = (b.seeds ?? 0) - (a.seeds ?? 0);
  if (seedDiff !== 0) return seedDiff;
  return (b.peers ?? 0) - (a.peers ?? 0);
};

export const sortSourcesByHealth = (torrents: MovieTorrent[]): MovieTorrent[] =>
  [...torrents].sort(compareSourceHealth);
