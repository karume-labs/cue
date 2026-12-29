import { MediaHeroContent } from "@/features/media/components/MediaHeroContent";
import {
  type MediaHeroProps,
  useMediaHeroState,
} from "@/features/media/components/use-media-hero-state";

export { heroHeightFor } from "@/features/media/components/use-media-hero-state";

// Backdrop with the title, rating, year, runtime and genres pinned to the top
// over the art, clear of the screen's top buttons. Light theme keeps most of
// the backdrop: a thin dark veil and a fade into the page colour near the
// bottom. The dark theme fades to black as before.
export const MediaHero = (props: MediaHeroProps) => {
  const state = useMediaHeroState(props);
  return <MediaHeroContent state={state} />;
};
