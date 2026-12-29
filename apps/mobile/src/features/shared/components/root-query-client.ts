import { QueryClient } from "@tanstack/react-query";

// Lists and details already come from the TMDB disk cache; keeping them in
// memory for a while longer means a tab switch reads no disk at all, and a
// screen that mounts again does not re-fetch just for mounting.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
    },
  },
});
