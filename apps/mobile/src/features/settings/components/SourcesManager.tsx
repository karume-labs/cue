import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import {
  Check,
  FolderOpen,
  FolderSearch,
  Pencil,
  Play,
  Plus,
  Server,
  Trash2,
  X,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { BORDER, PLACEHOLDER, POPOVER, PRIMARY } from "@/lib/colors";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import {
  listSourceFiles,
  type RemoteFile,
} from "@/services/sources/browseSource";
import { checkSource, statusLabel } from "@/services/sources/validateSource";
import { type SourceKind, useSourcesStore } from "@/stores/sourcesStore";

// Opens the player on a link the user brought. It needs no TMDB record, so the
// id is a placeholder and the player goes straight to the URL.
const playUrl = (uri: string, name: string) => {
  router.push({
    pathname: "/player/[type]/[id]",
    params: {
      type: "movie",
      id: "0",
      mode: "url",
      url: encodeURIComponent(uri),
      name: encodeURIComponent(name),
    },
  });
};

// Media the user brings: a video file on the phone, or their own server. Each
// row shows the last check, and the same form adds and edits.

interface Draft {
  id?: string;
  name: string;
  kind: SourceKind;
  uri: string;
  username: string;
  password: string;
}

const EMPTY: Draft = {
  name: "",
  kind: "file",
  uri: "",
  username: "",
  password: "",
};

const SourcesManager = () => {
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const sources = useSourcesStore((store) => store.sources);
  const addSource = useSourcesStore((store) => store.addSource);
  const updateSource = useSourcesStore((store) => store.updateSource);
  const removeSource = useSourcesStore((store) => store.removeSource);
  const setStatus = useSourcesStore((store) => store.setStatus);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // A source is the way to a whole library, so removing one asks first.
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    name: string;
  } | null>(null);
  // The folder listing of one server, opened from its row.
  const [browse, setBrowse] = useState<{
    name: string;
    loading: boolean;
    files: RemoteFile[];
    error?: string;
  } | null>(null);
  // The add/edit form is a bottom sheet, like the other settings sheets.
  const { sheetRef, handleDismiss } = useControlledSheet(draft != null);
  const snapPoints = useMemo(() => ["82%"], []);
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const openNew = () => {
    setFormError(null);
    setDraft({ ...EMPTY });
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
      copyToCacheDirectory: false,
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

  const openBrowse = async (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    setBrowse({ name: source.name, loading: true, files: [] });
    const result = await listSourceFiles(source);
    setBrowse({
      name: source.name,
      loading: false,
      files: result.files,
      error: result.error,
    });
  };

  const runCheck = async (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    setBusy(id);
    const check = await checkSource(source);
    setStatus(id, check.status, check.message);
    setBusy(null);
  };

  return (
    <View className="p-5 gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
            My sources
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            Your own files and media servers
          </Text>
        </View>
        <TouchableOpacity
          onPress={openNew}
          accessibilityRole="button"
          accessibilityLabel="Add a source"
          className="min-h-9 px-3 rounded-md bg-primary flex-row items-center gap-1.5"
        >
          <Icon as={Plus} size={14} className="text-primary-foreground" />
          <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
            Add
          </Text>
        </TouchableOpacity>
      </View>

      {sources.length === 0 && (
        <Text className="text-muted-foreground text-[13px] leading-[18px]">
          No sources yet. Add a video file on this phone, or the address of your
          own media server.
        </Text>
      )}

      {sources.map((source) => (
        <View
          key={source.id}
          className="rounded-md border border-border/60 bg-muted/20 p-3 gap-2"
        >
          <View className="flex-row items-center gap-2">
            <Icon
              as={source.kind === "file" ? FolderOpen : Server}
              size={16}
              className="text-primary"
            />
            <Text
              numberOfLines={1}
              className="text-foreground text-[15px] leading-[22px] font-semibold flex-1"
            >
              {source.name}
            </Text>
            <View
              className={`px-2 py-0.5 rounded-md border ${
                source.status === "ok"
                  ? "bg-primary/15 border-primary/40"
                  : source.status === "error"
                    ? "bg-destructive/15 border-destructive/40"
                    : "bg-muted border-border/60"
              }`}
            >
              <Text
                className={`text-[11px] leading-[14px] font-bold ${
                  source.status === "ok"
                    ? "text-primary"
                    : source.status === "error"
                      ? "text-destructive"
                      : "text-muted-foreground"
                }`}
              >
                {statusLabel(source.status)}
              </Text>
            </View>
          </View>

          <Text
            numberOfLines={1}
            className="text-muted-foreground text-[13px] leading-[18px]"
          >
            {source.uri}
          </Text>
          {source.statusMessage && (
            <Text className="text-muted-foreground text-[13px] leading-[18px]">
              {source.statusMessage}
            </Text>
          )}

          <View className="flex-row flex-wrap items-center gap-2">
            {source.kind === "file" ? (
              <TouchableOpacity
                onPress={() => playUrl(source.uri, source.name)}
                accessibilityRole="button"
                accessibilityLabel={`Play ${source.name}`}
                className="min-h-8 px-3 rounded-md bg-primary flex-row items-center gap-1.5"
              >
                <Icon as={Play} size={13} className="text-primary-foreground" />
                <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
                  Play
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => openBrowse(source.id)}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${source.name}`}
                className="min-h-8 px-3 rounded-md bg-primary flex-row items-center gap-1.5"
              >
                <Icon
                  as={FolderSearch}
                  size={13}
                  className="text-primary-foreground"
                />
                <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
                  Browse
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => runCheck(source.id)}
              disabled={busy === source.id}
              accessibilityRole="button"
              accessibilityLabel={`Check ${source.name}`}
              accessibilityState={{
                busy: busy === source.id,
                disabled: busy === source.id,
              }}
              className="min-h-8 min-w-12 px-3 rounded-md bg-muted border border-border/60 flex-row items-center justify-center gap-1.5"
            >
              {busy === source.id ? (
                <ActivityIndicator size="small" color={PRIMARY} />
              ) : (
                <>
                  <Icon as={Check} size={13} className="text-foreground" />
                  <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                    Check
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openEdit(source.id)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${source.name}`}
              className="min-h-8 px-3 rounded-md bg-muted border border-border/60 flex-row items-center gap-1.5"
            >
              <Icon as={Pencil} size={13} className="text-foreground" />
              <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                Edit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setPendingRemove(source)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${source.name}`}
              className="min-h-8 px-3 rounded-md bg-muted border border-border/60 flex-row items-center gap-1.5"
            >
              <Icon as={Trash2} size={13} className="text-muted-foreground" />
              <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold">
                Remove
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <Modal
        visible={browse != null}
        transparent
        animationType="slide"
        onRequestClose={() => setBrowse(null)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View
            className="bg-card border-t border-border rounded-t-md px-5 pt-4 max-h-[80%]"
            style={{ paddingBottom: sheetBottom }}
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-foreground font-bold text-[17px] leading-[24px] flex-1 pr-3">
                {browse?.name ?? "Files"}
              </Text>
              <TouchableOpacity
                onPress={() => setBrowse(null)}
                accessibilityRole="button"
                accessibilityLabel="Close the file list"
                className="size-9 items-center justify-center rounded-xs bg-muted"
              >
                <Icon as={X} size={16} className="text-foreground" />
              </TouchableOpacity>
            </View>

            {browse?.loading ? (
              <View className="items-center py-8">
                <ActivityIndicator color={PRIMARY} />
                <Text className="text-muted-foreground text-[13px] leading-[18px] mt-3">
                  Reading the folder…
                </Text>
              </View>
            ) : browse?.error ? (
              <Text className="text-muted-foreground text-[13px] leading-[18px] py-4">
                {browse.error}
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {(browse?.files ?? []).map((file) => (
                  <TouchableOpacity
                    key={file.url}
                    onPress={() => {
                      setBrowse(null);
                      playUrl(file.url, file.name);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Play ${file.name}`}
                    className="flex-row items-center gap-3 py-3 border-b border-border/40"
                  >
                    <Icon as={Play} size={14} className="text-primary" />
                    <Text
                      numberOfLines={1}
                      className="text-foreground text-[15px] leading-[22px] flex-1"
                    >
                      {file.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER }}
        handleIndicatorStyle={{ backgroundColor: BORDER }}
        enablePanDownToClose
        android_keyboardInputMode="adjustResize"
        onDismiss={handleDismiss}
      >
        <BottomSheetScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: sheetBottom,
          }}
          showsVerticalScrollIndicator={false}
        >
          {draft && (
            <View className="gap-3">
              <Text className="text-foreground text-[17px] leading-[24px] font-semibold">
                {draft.id ? "Edit source" : "New source"}
              </Text>

              <View className="flex-row gap-2">
                {(
                  [
                    ["file", "A file on this phone"],
                    ["server", "My media server"],
                  ] as const
                ).map(([kind, label]) => {
                  const active = draft.kind === kind;
                  return (
                    <TouchableOpacity
                      key={kind}
                      onPress={() => setDraft({ ...draft, kind })}
                      accessibilityRole="button"
                      accessibilityState={active ? { selected: true } : {}}
                      accessibilityLabel={label}
                      className={`flex-1 min-h-9 rounded-md border items-center justify-center px-2 ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                value={draft.name}
                onChangeText={(name) => setDraft({ ...draft, name })}
                placeholder="Name"
                placeholderTextColor={PLACEHOLDER}
                accessibilityLabel="Source name"
                selectionColor={PRIMARY}
                cursorColor={PRIMARY}
                className="h-11 rounded-md bg-muted border border-border/60 px-3 text-foreground text-[15px] leading-[22px]"
              />

              {draft.kind === "file" ? (
                <TouchableOpacity
                  onPress={pickFile}
                  accessibilityRole="button"
                  accessibilityLabel="Choose a video file"
                  className="h-11 rounded-md bg-muted border border-border/60 px-3 flex-row items-center gap-2"
                >
                  <Icon as={FolderOpen} size={15} className="text-primary" />
                  <Text
                    numberOfLines={1}
                    className="text-foreground text-[13px] leading-[18px] flex-1"
                  >
                    {draft.uri || "Choose a video file"}
                  </Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TextInput
                    value={draft.uri}
                    onChangeText={(uri) => setDraft({ ...draft, uri })}
                    placeholder="https://media.example.com"
                    placeholderTextColor={PLACEHOLDER}
                    selectionColor={PRIMARY}
                    cursorColor={PRIMARY}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    accessibilityLabel="Server address"
                    className="h-11 rounded-md bg-muted border border-border/60 px-3 text-foreground text-[13px] leading-[18px]"
                  />
                  <TextInput
                    value={draft.username}
                    onChangeText={(username) =>
                      setDraft({ ...draft, username })
                    }
                    placeholder="User name (optional)"
                    placeholderTextColor={PLACEHOLDER}
                    selectionColor={PRIMARY}
                    cursorColor={PRIMARY}
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Server user name"
                    className="h-11 rounded-md bg-muted border border-border/60 px-3 text-foreground text-[13px] leading-[18px]"
                  />
                  <TextInput
                    value={draft.password}
                    onChangeText={(password) =>
                      setDraft({ ...draft, password })
                    }
                    placeholder="Password (optional)"
                    placeholderTextColor={PLACEHOLDER}
                    selectionColor={PRIMARY}
                    cursorColor={PRIMARY}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Server password"
                    className="h-11 rounded-md bg-muted border border-border/60 px-3 text-foreground text-[13px] leading-[18px]"
                  />
                </>
              )}

              {formError && (
                <Text className="text-destructive text-[13px] leading-[18px]">
                  {formError}
                </Text>
              )}

              <View className="flex-row justify-end gap-2">
                <TouchableOpacity
                  onPress={() => {
                    setDraft(null);
                    setFormError(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel"
                  className="min-h-9 px-4 rounded-md border border-border items-center justify-center"
                >
                  <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={save}
                  accessibilityRole="button"
                  accessibilityLabel="Save source"
                  className="min-h-9 px-4 rounded-md bg-primary items-center justify-center"
                >
                  <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
                    Save
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </BottomSheetScrollView>
      </BottomSheetModal>

      <ConfirmSheet
        open={pendingRemove != null}
        title="Remove source"
        message={`Remove "${pendingRemove?.name ?? ""}"? You can add it again later.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Remove",
            variant: "destructive",
            onPress: () => {
              if (pendingRemove) removeSource(pendingRemove.id);
              setPendingRemove(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingRemove(null);
        }}
      />
    </View>
  );
};

export default SourcesManager;
