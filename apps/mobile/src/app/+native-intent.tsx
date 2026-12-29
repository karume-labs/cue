import { deepLinkRoute } from "@shared/deep-links";

// Routes the app's own cue:// links before Expo Router picks the screen, for
// both cold and warm starts. One handler means the app opens on the target
// screen directly instead of the old screen first.
interface RedirectSystemPathArgs {
  path: string;
  initial: boolean;
}

export const redirectSystemPath = ({
  path,
}: RedirectSystemPathArgs): string => {
  try {
    const route = deepLinkRoute(path);
    if (!route) return path;
    const query = route.params
      ? `?${new URLSearchParams(route.params).toString()}`
      : "";
    return `${route.pathname}${query}`;
  } catch {
    return path;
  }
};
