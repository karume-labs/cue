import type { BottomSheetScrollViewMethods } from "@gorhom/bottom-sheet";
import * as DocumentPicker from "expo-document-picker";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import {
  type Draft,
  EMPTY_DRAFT,
} from "@/features/settings/components/sources-types";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { checkSource } from "@/services/sources/validate-source";
import { useSourcesStore } from "@/stores/sources-store";

export const useSourceForm = () => {
  const sources = useSourcesStore((store) => store.sources);
  const addSource = useSourcesStore((store) => store.addSource);
  const updateSource = useSourcesStore((store) => store.updateSource);
  const setStatus = useSourcesStore((store) => store.setStatus);
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const formScrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const focusedFieldY = useRef(0);
  const fieldY = useRef<Record<string, number>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // The add/edit form is a bottom sheet, like the other settings sheets.
  const { sheetRef, handleDismiss } = useControlledSheet(draft != null);

  const openNew = () => {
    setFormError(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    setFormError(null);
    setDraft({
      id: source.id,
      name: source.name,
      kind: source.kind,
      uri: source.uri,
      username: source.username ?? "",
      password: source.password ?? "",
    });
  };

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "video/*",
      // Same fix as the main picker: the content:// URI fails with Error
      // 22000 in the player. The copy gives the player a file:// URI the app
      // owns.
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            uri: asset.uri,
            name: prev.name || (asset.name ?? "").replace(/\.[^.]+$/, ""),
          }
        : prev,
    );
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.uri.trim()) {
      setFormError("Add a file or an address first.");
      return;
    }
    if (draft.kind === "server" && !/^https?:\/\//i.test(draft.uri.trim())) {
      setFormError("The address must start with http:// or https://.");
      return;
    }
    const payload = {
      name:
        draft.name.trim() ||
        (draft.kind === "file" ? "Local file" : draft.uri.trim()),
      kind: draft.kind,
      uri: draft.uri.trim(),
      username: draft.username.trim() || undefined,
      password: draft.password || undefined,
    };
    const shell = {
      kind: payload.kind,
      uri: payload.uri,
      username: payload.username,
      password: payload.password,
    };
    // Optimistic: show the source in the list at once, then check it in the
    // background and write its status when the check answers.
    const id = draft.id ?? addSource(payload).id;
    if (draft.id) updateSource(draft.id, payload);
    setDraft(null);
    void checkSource(shell)
      .then((check) => setStatus(id, check.status, check.message))
      .catch((error) => console.warn("Source check failed:", error));
  };

  // Once the keyboard has taken its space, bring the focused field into view.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      formScrollRef.current?.scrollTo({
        y: Math.max(0, focusedFieldY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
  }, []);

  const cancel = () => {
    setDraft(null);
    setFormError(null);
  };

  const dismiss = () => {
    handleDismiss();
    setDraft(null);
    setFormError(null);
  };

  return {
    draft,
    setDraft,
    formError,
    sheetRef,
    formScrollRef,
    keyboardVisible,
    sheetBottom,
    fieldY,
    focusedFieldY,
    openNew,
    openEdit,
    pickFile,
    save,
    cancel,
    dismiss,
  };
};
