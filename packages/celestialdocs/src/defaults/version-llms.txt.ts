import type { APIRoute } from "astro";
import { asText, llmsText } from "../lib/ai.ts";
import { versionPaths } from "../lib/docs.ts";

export const getStaticPaths = versionPaths;

export const GET: APIRoute = async ({ props, site }) =>
	asText(await llmsText(props.version, site));
