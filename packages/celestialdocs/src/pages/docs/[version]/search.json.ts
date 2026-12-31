import type { APIRoute, GetStaticPaths } from "astro";
import { type Version, versionPaths } from "../../../lib/docs.ts";
import { getSearchPages } from "../../../lib/search.ts";

/** The stable version is in "/search.json"; each other version has its own file. */
export const getStaticPaths = versionPaths satisfies GetStaticPaths;

export const GET: APIRoute<{ version: Version }> = async ({ props }) =>
	Response.json(await getSearchPages(props.version));
