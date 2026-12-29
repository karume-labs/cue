import { Server } from "lucide-react-native";
import { View } from "react-native";
import { SettingsRow } from "@/features/settings/components/SettingsRow";
import { SourceBrowseModal } from "@/features/settings/components/SourceBrowseModal";
import { SourceFormSheet } from "@/features/settings/components/SourceFormSheet";
import { SourcesListSheet } from "@/features/settings/components/SourcesListSheet";
import { useSourceForm } from "@/features/settings/hooks/use-source-form";
import { useSourceList } from "@/features/settings/hooks/use-source-list";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";

// Optional extra media: a video file on the phone, or the user's own server.
// Cue works without these. Each row shows the last check, and the same form
// adds and edits.
export const SourcesManager = () => {
  const form = useSourceForm();
  const list = useSourceList();

  return (
    <View>
      <SettingsRow
        icon={Server}
        title="Own files and servers"
        subtitle={
          list.sources.length === 0
            ? "Optional · No extra sources added"
            : `Optional · ${list.sources.length} ${list.sources.length === 1 ? "source" : "sources"} added`
        }
        expanded={list.listOpen}
        onPress={list.openList}
        accessibilityLabel="Own files and servers"
      />

      <SourcesListSheet
        sources={list.sources}
        busy={list.busy}
        listOpen={list.listOpen}
        sheetRef={list.listSheetRef}
        onOpenChange={list.setListOpen}
        onDismiss={() => list.setListOpen(false)}
        onAdd={form.openNew}
        onCheck={list.runCheck}
        onEdit={form.openEdit}
        onRemove={list.setPendingRemove}
        onPlay={list.playFromList}
        onBrowse={list.openBrowse}
      />

      <SourceBrowseModal
        browse={list.browse}
        onClose={() => list.setBrowse(null)}
        onPlayFile={list.playFromList}
      />

      <SourceFormSheet
        draft={form.draft}
        formError={form.formError}
        sheetRef={form.sheetRef}
        formScrollRef={form.formScrollRef}
        keyboardVisible={form.keyboardVisible}
        sheetBottom={form.sheetBottom}
        fieldY={form.fieldY}
        focusedFieldY={form.focusedFieldY}
        onChangeDraft={form.setDraft}
        onPickFile={() => void form.pickFile()}
        onSave={() => void form.save()}
        onCancel={form.cancel}
        onDismiss={form.dismiss}
      />

      <ConfirmSheet
        open={list.pendingRemove != null}
        title="Remove source"
        message={`Remove "${list.pendingRemove?.name ?? ""}"? Cue keeps working without it. You can add it again later.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Remove",
            variant: "destructive",
            onPress: list.confirmRemove,
          },
        ]}
        onOpenChange={(open) => {
          if (!open) list.setPendingRemove(null);
        }}
      />
    </View>
  );
};
