import type { APIRoute } from "astro";
import { getShareCardForPath } from "@/lib/share-card-routes";

export const prerender = false;

export const GET: APIRoute = ({ params, url }) =>
  getShareCardForPath(params.path ?? "", url);
