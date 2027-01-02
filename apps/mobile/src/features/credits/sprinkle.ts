import type { CreditItem } from "@/features/credits/types";
import type { Movie } from "@/types/movie";

export type GridItem =
  | { kind: "movie"; key: string; movie: Movie }
  | { kind: "credit"; key: string; item: CreditItem };

// A project card is a small break between normal titles, not a whole row.
const FIRST_SLOT_AFTER = 6;
const SLOT_STEP = 8;

const isDue = (movieCount: number): boolean => {
  if (movieCount === FIRST_SLOT_AFTER) return true;
  if (movieCount < FIRST_SLOT_AFTER) return false;
  return (movieCount - FIRST_SLOT_AFTER) % SLOT_STEP === 0;
};

/**
 * Mixes the developer's projects into a grid of movies. Projects keep their
 * order and never replace a movie; when the grid grows they repeat.
 */
export const sprinkleProjects = (
  movies: Movie[],
  projects: CreditItem[],
): GridItem[] => {
  const items: GridItem[] = [];
  let projectCount = 0;
  for (let i = 0; i < movies.length; i++) {
    const movie = movies[i];
    items.push({ kind: "movie", key: `movie:${movie.id}`, movie });
    if (projects.length === 0 || !isDue(i + 1)) continue;
    const item = projects[projectCount % projects.length];
    items.push({
      kind: "credit",
      key: `credit:${item.id}:${projectCount}`,
      item,
    });
    projectCount += 1;
  }
  return items;
};
