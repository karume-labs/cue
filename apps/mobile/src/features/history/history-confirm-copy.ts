export type ConfirmState =
  | { kind: "clear" }
  | { kind: "delete"; title: string; keys: string[]; note?: string }
  | null;

export const historyConfirmCopy = (
  confirm: ConfirmState,
  totalItems: number,
) => {
  const title =
    confirm?.kind === "clear" ? "Clear watch history" : "Delete from history";
  const message =
    confirm?.kind === "clear"
      ? `Remove all ${totalItems} watch history ${
          totalItems === 1 ? "entry" : "entries"
        }? This cannot be undone.`
      : confirm?.kind === "delete"
        ? confirm.keys.length > 1
          ? `Remove ${confirm.keys.length} saved entries for "${confirm.title}"${
              confirm.note ? ` (${confirm.note})` : ""
            } from your watch history? This cannot be undone.`
          : `Remove "${confirm.title}"${
              confirm.note ? ` ${confirm.note}` : ""
            } from your watch history?`
        : "";

  return { title, message };
};
