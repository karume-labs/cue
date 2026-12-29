import { getMediaDetailViewDerived } from "@/features/media/components/media-detail-view-derived";
import { useMediaDetailScreenState } from "@/features/media/components/use-media-detail-screen-state";

export const useMediaDetailViewState = () => {
  const state = useMediaDetailScreenState();
  return { ...state, ...getMediaDetailViewDerived(state) };
};

type MediaDetailViewState = ReturnType<typeof useMediaDetailViewState>;

export type MediaDetailViewStateWithMovie = MediaDetailViewState & {
  movie: NonNullable<MediaDetailViewState["movie"]>;
};
