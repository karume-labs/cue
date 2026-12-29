// Server-side configuration for the static build and preview routes. Astro
// reads these from the process environment at build or request time.
export interface TmdbEnv {
  apiBaseURL: string;
  apiKey: string;
  accessToken: string;
}

export const getTmdbEnv = (): TmdbEnv => {
  const readAccessToken = process.env.TMDB_READ_ACCESS_TOKEN?.trim() || "";
  const bearerToken = process.env.TMDB_BEARER_TOKEN?.trim() || "";
  return {
    apiBaseURL:
      process.env.TMDB_API_BASE_URL?.trim() || "https://api.themoviedb.org/3",
    apiKey: process.env.TMDB_API_KEY?.trim() ?? "",
    accessToken: readAccessToken || bearerToken,
  };
};

export const getGithubToken = (): string | undefined =>
  process.env.GITHUB_TOKEN;
