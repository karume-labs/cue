export interface CategoryOption {
  id: string;
  name: string;
}

// Collections every user has from the start. They live outside the user's
// saved list, so they cannot be renamed or deleted, but a moment can be
// bookmarked in one exactly like a category the user made.
export const PREDEFINED_CATEGORIES: CategoryOption[] = [
  { id: "preset:favorites", name: "Favorites" },
  { id: "preset:watch-later", name: "Watch later" },
  { id: "preset:funny", name: "Funny" },
  { id: "preset:action", name: "Action" },
  { id: "preset:drama", name: "Drama" },
];

export const isPredefinedCategory = (id: string) =>
  PREDEFINED_CATEGORIES.some((category) => category.id === id);

export const mergeCategories = (user: CategoryOption[]): CategoryOption[] => [
  ...PREDEFINED_CATEGORIES,
  ...user,
];

export const categoryNameOf = (
  id: string | undefined,
  categories: CategoryOption[],
): string | undefined =>
  id ? categories.find((category) => category.id === id)?.name : undefined;
