import type { APIRoute } from "astro";
import { getLegacyShareCard } from "@/lib/share-card-routes";

export const prerender = false;

export const GET: APIRoute = ({ url }) => getLegacyShareCard(url);
