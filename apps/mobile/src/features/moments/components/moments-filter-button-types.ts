export type MomentKindFilter = "all" | "video" | "photo";

export type MomentOriginFilter = "all" | "mine" | "shared";

export interface MomentsFilterButtonProps {
  likedOnly: boolean;
  categoryId: string | null;
  kind: MomentKindFilter;
  origin: MomentOriginFilter;
  categories: { id: string; name: string }[];
  onChange: (next: {
    likedOnly: boolean;
    categoryId: string | null;
    kind: MomentKindFilter;
    origin: MomentOriginFilter;
  }) => void;
}

export interface Draft {
  likedOnly: boolean;
  categoryId: string | null;
  kind: MomentKindFilter;
  origin: MomentOriginFilter;
}
