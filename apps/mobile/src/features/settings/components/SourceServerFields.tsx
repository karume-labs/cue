import type { RefObject } from "react";
import type { LayoutChangeEvent } from "react-native";
import { SourceTextField } from "@/features/settings/components/SourceTextField";
import type { Draft } from "@/features/settings/components/sources-types";

interface SourceServerFieldsProps {
  draft: Draft;
  onChangeDraft: (draft: Draft) => void;
  fieldY: RefObject<Record<string, number>>;
  focusedFieldY: RefObject<number>;
}

export const SourceServerFields: React.FC<SourceServerFieldsProps> = ({
  draft,
  onChangeDraft,
  fieldY,
  focusedFieldY,
}) => {
  const bindField = (key: keyof Draft) => ({
    onLayout: (event: LayoutChangeEvent) => {
      fieldY.current[key] = event.nativeEvent.layout.y;
    },
    onFocus: () => {
      focusedFieldY.current = fieldY.current[key] ?? 0;
    },
  });

  return (
    <>
      <SourceTextField
        value={draft.uri}
        onChangeText={(uri) => onChangeDraft({ ...draft, uri })}
        {...bindField("uri")}
        placeholder="https://media.example.com"
        accessibilityLabel="Server address"
        textClassName="text-[13px] leading-[18px]"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <SourceTextField
        value={draft.username}
        onChangeText={(username) => onChangeDraft({ ...draft, username })}
        {...bindField("username")}
        placeholder="User name (optional)"
        accessibilityLabel="Server user name"
        textClassName="text-[13px] leading-[18px]"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <SourceTextField
        value={draft.password}
        onChangeText={(password) => onChangeDraft({ ...draft, password })}
        {...bindField("password")}
        placeholder="Password (optional)"
        accessibilityLabel="Server password"
        textClassName="text-[13px] leading-[18px]"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
    </>
  );
};
