import type { APIRoute } from "astro";
import { asText, hasLlms, llmsText, notFound } from "../../../lib/ai.ts";
import { versionPaths } from "../../../lib/docs.ts";

export const getStaticPaths = versionPaths;

export const GET: APIRoute = async ({ props, site }) =>
	hasLlms ? asText(await llmsText(props.version, site)) : notFound();
