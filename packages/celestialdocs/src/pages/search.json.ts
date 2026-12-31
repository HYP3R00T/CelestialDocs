import type { APIRoute } from "astro";
import { stable } from "../lib/docs.ts";
import { getSearchPages } from "../lib/search.ts";

export const GET: APIRoute = async () =>
	Response.json(await getSearchPages(stable));
