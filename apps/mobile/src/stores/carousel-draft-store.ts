import { create } from "zustand";
import { deleteMomentFile } from "@/services/moments/moment-service";
import { useMomentsStore } from "@/stores/moments-store";
import type { Moment } from "@/stores/moments-store-helpers";

export interface CarouselShot {
  path: string;
  galleryUri?: string;
  frameSeconds: number;
}

export type CarouselBase = Omit<
  Moment,
  | "id"
  | "createdAt"
  | "path"
  | "galleryUri"
  | "startSeconds"
  | "endSeconds"
  | "kind"
  | "exported"
  | "photos"
>;

export interface CarouselDraft {
  base: CarouselBase;
  shots: CarouselShot[];
}

interface CarouselDraftState {
  draft: CarouselDraft | null;
  addShot: (base: CarouselBase, shot: CarouselShot) => number;
  removeShot: (index: number) => void;
  clear: () => void;
}

const sameTarget = (a: CarouselBase, b: CarouselBase): boolean =>
  a.mediaId === b.mediaId && a.title === b.title;

export const useCarouselDraftStore = create<CarouselDraftState>((set, get) => ({
  draft: null,
  addShot: (base, shot) => {
    const current = get().draft;
    if (current && sameTarget(current.base, base)) {
      const shots = [...current.shots, shot];
      set({ draft: { base: { ...current.base, ...base }, shots } });
      return shots.length;
    }
    if (current) {
      for (const old of current.shots) deleteMomentFile(old.path);
    }
    set({ draft: { base, shots: [shot] } });
    return 1;
  },
  removeShot: (index) => {
    const current = get().draft;
    const shot = current?.shots[index];
    if (!current || !shot) return;
    const shots = current.shots.filter((_, itemIndex) => itemIndex !== index);
    set({ draft: shots.length > 0 ? { ...current, shots } : null });
    deleteMomentFile(shot.path);
  },
  clear: () => set({ draft: null }),
}));

export const finishCarouselDraft = (): Moment | null => {
  const draft = useCarouselDraftStore.getState().draft;
  if (!draft || draft.shots.length === 0) return null;
  const first = draft.shots[0];
  const photos = draft.shots.map((shot) => ({
    path: shot.path,
    galleryUri: shot.galleryUri,
    frameSeconds: shot.frameSeconds,
  }));
  const moment = useMomentsStore.getState().addMoment({
    ...draft.base,
    startSeconds: first.frameSeconds,
    endSeconds: first.frameSeconds,
    path: first.path,
    galleryUri: first.galleryUri,
    kind: "photo",
    exported: true,
    photos,
  });
  useCarouselDraftStore.getState().clear();
  return moment;
};

export const discardCarouselDraft = (): void => {
  const draft = useCarouselDraftStore.getState().draft;
  if (draft) {
    for (const shot of draft.shots) deleteMomentFile(shot.path);
  }
  useCarouselDraftStore.getState().clear();
};
