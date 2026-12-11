import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// Categories the user makes for clips and highlights ("Funny", "Fight scenes").
// An item keeps the id, so a rename shows up everywhere at once.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export interface Category {
  id: string;
  name: string;
  createdAt: string;
}

interface CategoriesState {
  categories: Category[];
  addCategory: (name: string) => Category | null;
  renameCategory: (id: string, name: string) => void;
  removeCategory: (id: string) => void;
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const useCategoriesStore = create<CategoriesState>()(
  persist(
    (set) => ({
      categories: [],
      addCategory: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return null;
        const entry: Category = {
          id: newId(),
          name: trimmed,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ categories: [...state.categories, entry] }));
        return entry;
      },
      renameCategory: (id, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        set((state) => ({
          categories: state.categories.map((category) =>
            category.id === id ? { ...category, name: trimmed } : category,
          ),
        }));
      },
      removeCategory: (id) =>
        set((state) => ({
          categories: state.categories.filter((category) => category.id !== id),
        })),
    }),
    {
      name: "categories-storage",
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
