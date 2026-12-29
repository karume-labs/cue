import { beforeEach, expect, mock, test } from "bun:test";

const saved = new Map<string, string>();

mock.module("react-native-mmkv", () => ({
  createMMKV: () => ({
    set: (key: string, value: string) => {
      saved.set(key, value);
    },
    getString: (key: string) => saved.get(key),
    remove: (key: string) => {
      saved.delete(key);
    },
  }),
}));

const { appStorePersistOptions } = await import(
  "@/features/shared/store/app-store-persist-options"
);
const { useAppStore } = await import("@/features/shared/store/use-app-store");
const { getSourcePickMode, shouldAutoPickSource } = await import(
  "@/features/media/services/pick-source/source-pick-mode"
);
const { APP_STORAGE_NAME } = await import("@/lib/constants");

beforeEach(() => {
  saved.clear();
  useAppStore.getState().updateSettings({ sourcePickMode: "auto" });
});

test("auto pick is the default and manual applies at action time", () => {
  expect(useAppStore.getState().settings.sourcePickMode).toBe("auto");
  expect(getSourcePickMode()).toBe("auto");
  expect(shouldAutoPickSource()).toBe(true);

  useAppStore.getState().updateSettings({ sourcePickMode: "manual" });
  expect(getSourcePickMode()).toBe("manual");
  expect(shouldAutoPickSource()).toBe(false);

  const stored = JSON.parse(saved.get(APP_STORAGE_NAME) ?? "{}") as {
    state?: { settings?: { sourcePickMode?: string } };
  };
  expect(stored.state?.settings?.sourcePickMode).toBe("manual");
});

test("older saved settings without source picking migrate to auto", async () => {
  const migrated = await appStorePersistOptions.migrate?.(
    { settings: { markPreviousEpisodes: "never" }, hiddenCues: [] },
    16,
  );
  expect(migrated?.settings.sourcePickMode).toBe("auto");
});
