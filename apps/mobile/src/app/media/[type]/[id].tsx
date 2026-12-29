import { MediaDetailError } from "@/features/media/components/MediaDetailError";
import { MediaDetailScreenContent } from "@/features/media/components/MediaDetailScreenContent";
import { MediaDetailSkeleton } from "@/features/media/components/MediaDetailSkeleton";
import { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";

const MediaDetailScreen = () => {
  const state = useMediaDetailViewState();
  const { isLoading, isRefetching, mediaType, pullRefreshing, refetch } = state;
  // Data already held from the listing draws the page at once; the skeleton is
  // only for a title with no record in hand yet.
  if (!state.movie && (isLoading || pullRefreshing)) {
    return <MediaDetailSkeleton mediaType={mediaType} />;
  }
  if (!state.movie) {
    return (
      <MediaDetailError
        isRetrying={isRefetching}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  const viewState = { ...state, movie: state.movie };
  return <MediaDetailScreenContent state={viewState} />;
};

export default MediaDetailScreen;
