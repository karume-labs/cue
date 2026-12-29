import { mock } from "bun:test";
import type { HelpContent } from "@/features/help/types";

export const saved = new Map<string, string>();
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

export const helpCalls = {
  show: [] as HelpContent[],
  open: [] as HelpContent[],
};
mock.module("@/features/help/help-context", () => ({
  HELP_TIP_MS: 1000,
  useHelp: () => ({
    showHelp: (content: HelpContent) => {
      helpCalls.show.push(content);
    },
    openHelp: (content: HelpContent) => {
      helpCalls.open.push(content);
    },
    helpOpen: false,
  }),
}));

export const hapticCalls: string[] = [];
mock.module("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "light" },
  impactAsync: async (style: string) => {
    hapticCalls.push(style);
  },
}));

const slots: unknown[] = [];
const effects: Array<() => unknown> = [];
let cursor = 0;
export const resetHooks = () => {
  slots.length = 0;
  effects.length = 0;
  cursor = 0;
};
export const flushEffects = () => {
  for (const effect of effects.splice(0)) effect();
};
const reactMock = {
  useCallback: <T>(callback: T) => callback,
  useDebugValue: () => {},
  useEffect: (effect: () => unknown) => {
    effects.push(effect);
  },
  useMemo: <T>(factory: () => T) => factory(),
  useRef: <T>(initial: T) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = { current: initial };
    return slots[index] as { current: T };
  },
  useState: <T>(initial: T) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = initial;
    const set = (next: T | ((prev: T) => T)) => {
      const prev = slots[index] as T;
      slots[index] =
        typeof next === "function" ? (next as (value: T) => T)(prev) : next;
    };
    return [slots[index] as T, set] as const;
  },
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) =>
    getSnapshot(),
};
mock.module("react", () => ({ default: reactMock, ...reactMock }));
mock.module("expo-router", () => ({ usePathname: () => "/home" }));
mock.module("react-native", () => ({
  Animated: {
    Value: class {
      stopAnimation() {}
      setValue() {}
    },
    timing: () => ({ start: () => {} }),
  },
  Easing: { linear: () => {} },
  useWindowDimensions: () => ({ height: 800, width: 400 }),
}));
mock.module("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
mock.module("@/lib/overlay-gate", () => ({ useOverlayRegistration: () => {} }));
mock.module("@/lib/responsive", () => ({
  useResponsive: () => ({ sideRail: false }),
}));
mock.module("@/lib/use-theme-colors", () => ({ useThemeColors: () => ({}) }));

export const { useAppStore } = await import(
  "@/features/shared/store/use-app-store"
);
export const { useHelpPress, HELP_ACTION_NAME } = await import(
  "@/features/help/use-help-press"
);
export const { useHelpProviderStatePart } = await import(
  "@/features/help/use-use-help-provider-state-part"
);
export const { appStorePersistOptions } = await import(
  "@/features/shared/store/app-store-persist-options"
);
export const { create } = await import("zustand");
export const { persist } = await import("zustand/middleware");

export const sampleHelp: HelpContent = {
  label: "Filter",
  description: "Filters the list.",
};
export const setHelpers = (helpersEnabled: boolean) => {
  useAppStore.setState({
    settings: { ...useAppStore.getState().settings, helpersEnabled },
  });
};
export const renderProvider = () => {
  cursor = 0;
  effects.length = 0;
  return useHelpProviderStatePart();
};
