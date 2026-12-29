import { MediaDetailSkeletonContent } from "@/features/media/components/MediaDetailSkeletonContent";
import {
  type MediaDetailSkeletonProps,
  useMediaDetailSkeletonState,
} from "@/features/media/components/use-media-detail-skeleton-state";

export type { MediaDetailSkeletonProps } from "@/features/media/components/use-media-detail-skeleton-state";

export const MediaDetailSkeleton = (props: MediaDetailSkeletonProps) => {
  const state = useMediaDetailSkeletonState(props);
  return <MediaDetailSkeletonContent state={state} />;
};
