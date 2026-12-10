// Groups highlights or clips by the media they came from, so everything from
// one show or film sits together. Groups follow the newest item inside them,
// and the items themselves are newest first.

export interface MediaGroup<T> {
  mediaId: string;
  title: string;
  items: T[];
}

interface Groupable {
  mediaId: string;
  title: string;
  createdAt: string;
}

export const groupByMedia = <T extends Groupable>(
  items: T[],
): MediaGroup<T>[] => {
  const map = new Map<string, MediaGroup<T> & { latest: string }>();
  for (const item of items) {
    const group = map.get(item.mediaId) ?? {
      mediaId: item.mediaId,
      title: item.title,
      items: [],
      latest: item.createdAt,
    };
    group.items.push(item);
    if (item.createdAt > group.latest) group.latest = item.createdAt;
    map.set(item.mediaId, group);
  }
  return [...map.values()]
    .sort((a, b) => b.latest.localeCompare(a.latest))
    .map(({ latest, ...group }) => {
      group.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return group;
    });
};

/** "S01E05" for a show, or null when the item is a film. */
export const episodeLabel = (
  season?: number,
  episode?: number,
): string | null =>
  season != null && episode != null
    ? `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`
    : null;
