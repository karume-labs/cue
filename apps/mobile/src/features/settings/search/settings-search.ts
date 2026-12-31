import type { ScoredId } from "@/features/advanced-search/ranking";
import { normalizeQuery } from "@/features/search/engine";
import type { SettingsSearchDoc } from "@/features/settings/search/settings-search-docs";

// Settings search is smaller than title search: it ranks the Settings rows by
// words first, and the hook then adds meaning matches from the local model.
// Filler words are dropped so "how do I change the theme" still finds Theme.
export const SETTINGS_MIN_SEMANTIC = 0.38;

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "to",
  "of",
  "in",
  "on",
  "for",
  "and",
  "or",
  "with",
  "my",
  "me",
  "i",
  "how",
  "do",
  "can",
  "what",
  "when",
  "where",
  "why",
  "who",
  "want",
  "need",
  "look",
  "looking",
  "see",
  "on",
  "off",
  "change",
  "turn",
  "set",
  "make",
  "use",
  "using",
  "enable",
  "disable",
  "option",
  "options",
  "setting",
  "settings",
  "this",
  "that",
  "it",
  "is",
  "are",
  "be",
]);

interface DocFields {
  title: string;
  subtitle: string;
  section: string;
  keywords: string[];
}

const fieldsOf = (doc: SettingsSearchDoc): DocFields => ({
  title: normalizeQuery(doc.title),
  subtitle: normalizeQuery(doc.subtitle),
  section: normalizeQuery(doc.section),
  keywords: doc.keywords.map((keyword) => normalizeQuery(keyword)),
});

const matchField = (field: string, token: string): number => {
  if (!field) return 0;
  const words = field.split(" ");
  if (words.includes(token)) return 10;
  if (token.length >= 3 && words.some((word) => word.startsWith(token))) {
    return 7;
  }
  if (token.length >= 3 && field.includes(token)) return 4;
  return 0;
};

const tokenScore = (fields: DocFields, token: string): number => {
  const title = matchField(fields.title, token) * 3;
  const subtitle = matchField(fields.subtitle, token);
  const section = matchField(fields.section, token);
  const keyword = Math.max(
    0,
    ...fields.keywords.map((word) => matchField(word, token) * 2),
  );
  return Math.max(title, subtitle, section, keyword);
};

export const settingsKeywordRank = (
  docs: SettingsSearchDoc[],
  query: string,
): ScoredId[] => {
  const raw = normalizeQuery(query).split(" ").filter(Boolean);
  if (raw.length === 0) return [];
  const meaningful = raw.filter((token) => !STOP_WORDS.has(token));
  const tokens =
    meaningful.length > 0
      ? meaningful
      : raw.filter((token) => token.length >= 2);
  if (tokens.length === 0) return [];

  // With two or more words, most of them must match. One stray word must not
  // pull in unrelated settings.
  const needed = tokens.length === 1 ? 1 : Math.ceil(tokens.length * 0.6);
  const phrase = tokens.join(" ");
  const rows: ScoredId[] = [];
  for (const doc of docs) {
    const fields = fieldsOf(doc);
    let matched = 0;
    let score = 0;
    for (const token of tokens) {
      const hit = tokenScore(fields, token);
      if (hit > 0) {
        matched += 1;
        score += hit;
      }
    }
    if (matched === 0 || matched < needed) continue;
    const hasPhrase = [fields.title, ...fields.keywords].some((field) =>
      field.includes(phrase),
    );
    rows.push({ id: doc.id, score: score + (hasPhrase ? 30 : 0) });
  }
  return rows.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
};
