import type { ResumeTarget } from "@/components/core/movie-card-types";
import {
  downloadEpisode,
  downloadMovie,
} from "@/features/media/services/pick-source/download-actions";
import {
  playEpisode,
  playMovie,
} from "@/features/media/services/pick-source/play-actions";
import { toast } from "@/features/shared/store/toast-store";
import type { Movie } from "@/types/movie";

interface CardOptions {
  movie: Movie;
  preferredQuality: string;
  resumeTarget?: ResumeTarget;
}

const showDownloadError = (error: unknown) => {
  console.error("Failed to start movie download:", error);
  toast(
    error instanceof Error && error.message
      ? error.message
      : "Could not start this download.",
    "error",
  );
};

export const showCardTarget = (resumeTarget?: ResumeTarget): ResumeTarget =>
  resumeTarget ?? { season: 1, episode: 1 };

export const playFromCard = (
  movie: Movie,
  preferredQuality: string,
  resume = false,
): void => {
  // Shows play an episode target through playShowFromCard.
  if (movie.mediaType !== "movie") return;
  playMovie(movie, preferredQuality, resume);
};

export const playShowFromCard = async ({
  movie,
  preferredQuality,
  resumeTarget,
}: CardOptions): Promise<void> => {
  if (movie.mediaType !== "tv") return;
  const target = showCardTarget(resumeTarget);
  await playEpisode(movie, target.season, target.episode, {
    preferredQuality,
    resume: resumeTarget != null,
  });
};

export const downloadFromCard = ({
  movie,
  preferredQuality,
  resumeTarget,
}: CardOptions): void => {
  if (movie.mediaType === "movie") {
    void downloadMovie(movie, preferredQuality).catch(showDownloadError);
    return;
  }
  // A new show downloads from the start; one in progress continues its
  // current episode. The source list opens only when no source resolves.
  const target = showCardTarget(resumeTarget);
  void downloadEpisode(
    movie,
    target.season,
    target.episode,
    preferredQuality,
  ).catch(showDownloadError);
};
