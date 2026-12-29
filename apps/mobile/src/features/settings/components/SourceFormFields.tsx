import { FolderOpen } from "lucide-react-native";
import type { RefObject } from "react";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { SourceKindPicker } from "@/features/settings/components/SourceKindPicker";
import { SourceServerFields } from "@/features/settings/components/SourceServerFields";
import { SourceTextField } from "@/features/settings/components/SourceTextField";
import type { Draft } from "@/features/settings/components/sources-types";

interface SourceFormFieldsProps {
  draft: Draft;
  formError: string | null;
  onChangeDraft: (draft: Draft) => void;
  onPickFile: () => void;
  fieldY: RefObject<Record<string, number>>;
  focusedFieldY: RefObject<number>;
}

export const SourceFormFields: React.FC<SourceFormFieldsProps> = ({
  draft,
  formError,
  onChangeDraft,
  onPickFile,
  fieldY,
  focusedFieldY,
}) => (
  <View className="gap-3">
    <Text className="text-foreground text-[17px] leading-[24px] font-semibold">
      {draft.id ? "Edit source" : "New source"}
    </Text>

    <SourceKindPicker
      kind={draft.kind}
      onChange={(kind) => onChangeDraft({ ...draft, kind })}
    />

    <SourceTextField
      value={draft.name}
      onChangeText={(name) => onChangeDraft({ ...draft, name })}
      onLayout={(event) => {
        fieldY.current.name = event.nativeEvent.layout.y;
      }}
      onFocus={() => {
        focusedFieldY.current = fieldY.current.name ?? 0;
      }}
      placeholder="Name"
      accessibilityLabel="Source name"
      textClassName="text-[15px] leading-[22px]"
    />

    {draft.kind === "file" ? (
      <TouchableOpacity
        onPress={onPickFile}
        accessibilityRole="button"
        accessibilityLabel="Choose a video file"
        className="h-11 rounded-md bg-muted border border-border/60 px-3 flex-row items-center gap-2"
      >
        <Text
          numberOfLines={1}
          className="text-foreground text-[13px] leading-[18px] flex-1"
        >
          {draft.uri || "Choose a video file"}
        </Text>
        <Icon as={FolderOpen} size={15} className="text-primary" />
      </TouchableOpacity>
    ) : (
      <SourceServerFields
        draft={draft}
        onChangeDraft={onChangeDraft}
        fieldY={fieldY}
        focusedFieldY={focusedFieldY}
      />
    )}

    {formError && (
      <Text className="text-destructive text-[13px] leading-[18px]">
        {formError}
      </Text>
    )}
  </View>
);
