import type { ModelFileName } from "@/features/advanced-search/model/manifest";
import { storage } from "@/features/shared/store/storage";

const RESUME_KEY = (name: ModelFileName) => `advanced-search-resume-${name}`;

export const readResume = (name: ModelFileName): string | undefined =>
  storage.getString(RESUME_KEY(name)) ?? undefined;

export const writeResume = (name: ModelFileName, data?: string) => {
  if (data) storage.set(RESUME_KEY(name), data);
  else storage.remove(RESUME_KEY(name));
};
