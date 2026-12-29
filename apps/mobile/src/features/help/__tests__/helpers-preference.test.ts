import { beforeEach, expect, test } from "bun:test";
import {
  appStorePersistOptions,
  create,
  flushEffects,
  HELP_ACTION_NAME,
  hapticCalls,
  helpCalls,
  persist,
  renderProvider,
  resetHooks,
  sampleHelp,
  saved,
  setHelpers,
  useAppStore,
  useHelpPress,
} from "@/features/help/__tests__/help-test-runtime";
import type { AppState } from "@/features/shared/store/types";
import { APP_STORAGE_NAME } from "@/lib/constants";

beforeEach(() => {
  helpCalls.show.length = 0;
  helpCalls.open.length = 0;
  hapticCalls.length = 0;
  resetHooks();
});

test("helpers off hides long-press labels and screen-reader help actions", () => {
  setHelpers(false);
  const plain = useHelpPress({ help: sampleHelp });
  expect(plain.onLongPress).toBeUndefined();
  expect(plain.accessibilityActions).toBeUndefined();
  expect(plain.accessibilityHint).toBeUndefined();
  expect(plain.onAccessibilityAction).toBeUndefined();

  resetHooks();
  let customActions = 0;
  const actions = [{ name: "custom", label: "Custom" }];
  const custom = useHelpPress({
    help: sampleHelp,
    accessibilityActions: actions,
    accessibilityHint: "Opens the filter",
    onAccessibilityAction: () => {
      customActions += 1;
    },
  });
  expect(custom.accessibilityActions).toEqual(actions);
  expect(custom.accessibilityHint).toBe("Opens the filter");
  custom.onAccessibilityAction?.({
    nativeEvent: { actionName: HELP_ACTION_NAME },
  } as never);
  expect(customActions).toBe(1);
  expect(helpCalls.show).toEqual([]);
  expect(helpCalls.open).toEqual([]);
  expect(hapticCalls).toEqual([]);
});

test("helpers on offers the label, dialog and screen-reader action", () => {
  setHelpers(true);
  const result = useHelpPress({ help: sampleHelp });
  expect(result.accessibilityActions).toEqual([
    { name: HELP_ACTION_NAME, label: "What does this do?" },
  ]);
  expect(result.accessibilityHint).toBe(sampleHelp.description);
  result.onLongPress?.({ stopPropagation: () => {} } as never);
  expect(helpCalls.show).toEqual([sampleHelp]);
  expect(hapticCalls).toEqual(["light"]);
  result.onAccessibilityAction?.({
    nativeEvent: { actionName: HELP_ACTION_NAME },
  } as never);
  expect(helpCalls.open).toEqual([sampleHelp]);
});

test("helpers off keeps the label and dialog hidden", () => {
  setHelpers(false);
  const first = renderProvider();
  first.showHelp(sampleHelp);
  first.openHelp(sampleHelp);
  const next = renderProvider();
  expect(next.tip).toBeNull();
  expect(next.dialog).toBeNull();
});

test("turning helpers off clears an open dialog", () => {
  setHelpers(true);
  const first = renderProvider();
  first.openHelp(sampleHelp);
  const open = renderProvider();
  expect(open.dialog).toEqual(sampleHelp);
  setHelpers(false);
  renderProvider();
  flushEffects();
  const closed = renderProvider();
  expect(closed.dialog).toBeNull();
  expect(closed.tip).toBeNull();
});

test("Show helpers stays off after a fresh store reloads", async () => {
  saved.clear();
  setHelpers(true);
  useAppStore.getState().updateSettings({ helpersEnabled: false });
  const stored = JSON.parse(saved.get(APP_STORAGE_NAME) ?? "{}") as {
    state?: { settings?: { helpersEnabled?: boolean } };
  };
  expect(stored.state?.settings?.helpersEnabled).toBe(false);

  const current = useAppStore.getState();
  const fresh = create<AppState>()(
    persist(
      () => ({
        ...current,
        settings: { ...current.settings, helpersEnabled: true },
      }),
      appStorePersistOptions,
    ),
  );
  await fresh.persist.rehydrate();
  expect(fresh.getState().settings.helpersEnabled).toBe(false);
});
