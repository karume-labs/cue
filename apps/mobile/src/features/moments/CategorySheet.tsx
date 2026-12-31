import { CategorySheetContent } from "@/features/moments/CategorySheetContent";
import {
  type CategorySheetProps,
  useCategorySheetState,
} from "@/features/moments/CategorySheetState";

// One panel for two jobs: give a moment a category, and keep the
// list of categories (add, rename, remove). Rows pick a category; the pencil
// turns the panel into the editor.
export const CategorySheet = (props: CategorySheetProps) => {
  const state = useCategorySheetState(props);
  return <CategorySheetContent state={state} />;
};
