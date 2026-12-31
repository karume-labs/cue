import { forwardRef, useImperativeHandle, useState } from "react";
import { CategorySheet } from "@/features/moments/CategorySheet";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { useMomentsStore } from "@/stores/moments-store";

interface DeleteTarget {
  id: string;
  label: string;
}

interface CategoryTarget {
  id: string;
  current?: string;
}

interface MomentsAuxSheetsProps {
  onClearCategoryFilter: () => void;
}

export interface MomentsAuxSheetsHandle {
  openDelete: (target: DeleteTarget) => void;
  openCategory: (target: CategoryTarget) => void;
}

export const MomentsAuxSheets = forwardRef<
  MomentsAuxSheetsHandle,
  MomentsAuxSheetsProps
>(({ onClearCategoryFilter }, ref) => {
  const removeMoment = useMomentsStore((store) => store.removeMoment);
  const setMomentCategory = useMomentsStore((store) => store.setCategory);
  // A delete waits for a second tap: the moment is gone for good.
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);
  const [categoryTarget, setCategoryTarget] = useState<CategoryTarget | null>(
    null,
  );

  useImperativeHandle(ref, () => ({
    openDelete: (target) => setPendingDelete(target),
    openCategory: (target) => setCategoryTarget(target),
  }));

  return (
    <>
      <ConfirmSheet
        open={pendingDelete != null}
        title="Delete moment"
        message={`Remove "${pendingDelete?.label ?? ""}" from your moments? This cannot be undone.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (!pendingDelete) return;
              removeMoment(pendingDelete.id);
              setPendingDelete(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      />

      <CategorySheet
        visible={categoryTarget != null}
        selectedId={categoryTarget?.current}
        onSelect={(categoryId) => {
          if (!categoryTarget) return;
          setMomentCategory(categoryTarget.id, categoryId ?? undefined);
          onClearCategoryFilter();
          setCategoryTarget(null);
        }}
        onClose={() => setCategoryTarget(null)}
      />
    </>
  );
});
