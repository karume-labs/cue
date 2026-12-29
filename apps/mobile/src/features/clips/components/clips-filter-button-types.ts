export type ClipKindFilter = "all" | "video" | "photo";

export type ClipOriginFilter = "all" | "mine" | "shared";

export interface ClipsFilterButtonProps {
  likedOnly: boolean;
  categoryId: string | null;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
  categories: { id: string; name: string }[];
  onChange: (next: {
    likedOnly: boolean;
    categoryId: string | null;
    kind: ClipKindFilter;
    origin: ClipOriginFilter;
  }) => void;
}

export interface Draft {
  likedOnly: boolean;
  categoryId: string | null;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
}
