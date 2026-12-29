import { beforeEach, expect, test } from "bun:test";
import {
  MAX_TOASTS,
  toast,
  useToastStore,
} from "@/features/shared/store/toast-store";

const messages = () =>
  useToastStore.getState().toasts.map((item) => item.message);

beforeEach(() => {
  useToastStore.getState().hide();
});

test("toasts stack up to three and the oldest pops to make room", () => {
  const { show } = useToastStore.getState();
  show("one");
  show("two");
  show("three");
  expect(messages()).toEqual(["one", "two", "three"]);
  expect(useToastStore.getState().toasts.length).toBe(MAX_TOASTS);
  show("four");
  expect(messages()).toEqual(["two", "three", "four"]);
});

test("dismiss removes only that toast", () => {
  const { show } = useToastStore.getState();
  show("one");
  show("two");
  const first = useToastStore.getState().toasts[0];
  useToastStore.getState().dismiss(first.id);
  expect(messages()).toEqual(["two"]);
});

test("hide clears the whole stack", () => {
  const { show } = useToastStore.getState();
  show("one");
  show("two");
  useToastStore.getState().hide();
  expect(messages()).toEqual([]);
});

test("a toast leaves when its time ends", async () => {
  useToastStore.getState().show("short", "info", 15);
  expect(messages()).toEqual(["short"]);
  await new Promise((resolve) => setTimeout(resolve, 40));
  expect(messages()).toEqual([]);
});

test("an action toast stays longer than a plain one", () => {
  toast("Saved");
  expect(useToastStore.getState().toasts[0].durationMs).toBe(4200);
  toast("Undo", "info", { label: "Undo", onPress: () => {} });
  expect(useToastStore.getState().toasts[1].durationMs).toBe(6500);
});
