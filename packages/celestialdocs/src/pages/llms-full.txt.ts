import type { APIRoute } from "astro";
import { asText, hasLlms, llmsFullText, notFound } from "../lib/ai.ts";
import { stable } from "../lib/docs.ts";

export const GET: APIRoute = async ({ site }) =>
	hasLlms ? asText(await llmsFullText(stable, site)) : notFound();
