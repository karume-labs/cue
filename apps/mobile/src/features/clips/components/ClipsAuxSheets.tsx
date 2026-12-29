import { forwardRef, useImperativeHandle, useState } from "react";
import { CategorySheet } from "@/features/clips/CategorySheet";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { useClipsStore } from "@/stores/clips-store";

interface DeleteTarget {
  id: string;
  label: string;
}

interface CategoryTarget {
  id: string;
  current?: string;
}

interface ClipsAuxSheetsProps {
  onClearCategoryFilter: () => void;
}

export interface ClipsAuxSheetsHandle {
  openDelete: (target: DeleteTarget) => void;
  openCategory: (target: CategoryTarget) => void;
}

export const ClipsAuxSheets = forwardRef<
  ClipsAuxSheetsHandle,
  ClipsAuxSheetsProps
>(({ onClearCategoryFilter }, ref) => {
  const removeClip = useClipsStore((store) => store.removeClip);
  const setClipCategory = useClipsStore((store) => store.setCategory);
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
        title="Delete clip"
        message={`Remove "${pendingDelete?.label ?? ""}" from your clips? This cannot be undone.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (!pendingDelete) return;
              removeClip(pendingDelete.id);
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
          setClipCategory(categoryTarget.id, categoryId ?? undefined);
          onClearCategoryFilter();
          setCategoryTarget(null);
        }}
        onClose={() => setCategoryTarget(null)}
      />
    </>
  );
});
