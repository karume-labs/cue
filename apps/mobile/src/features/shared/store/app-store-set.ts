import type { StoreApi } from "zustand";
import type { AppState } from "@/features/shared/store/types";

export type AppStoreSet = StoreApi<AppState>["setState"];
