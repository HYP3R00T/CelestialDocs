import type { APIRoute } from "astro";
import { asText, llmsText } from "../lib/ai.ts";
import { stable } from "../lib/docs.ts";

export const GET: APIRoute = async ({ site }) =>
	asText(await llmsText(stable, site));
