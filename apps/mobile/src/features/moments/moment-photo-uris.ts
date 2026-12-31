import type { Moment, MomentPhoto } from "@/stores/moments-store-helpers";

export const photoUri = (path: string): string =>
  path.startsWith("file://") ? path : `file://${path}`;

// A single photo moment has no photos list yet; it is one photo at moment.path.
export const momentPhotosOf = (
  moment: Pick<Moment, "path" | "galleryUri" | "photos">,
): MomentPhoto[] => {
  if (moment.photos && moment.photos.length > 0) return moment.photos;
  if (!moment.path) return [];
  return [{ path: moment.path, galleryUri: moment.galleryUri }];
};
