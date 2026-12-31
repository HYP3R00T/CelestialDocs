import type { APIRoute, GetStaticPaths } from "astro";
import { getSearchPages } from "../../../lib/search.ts";
import { type Version, versions } from "../../../lib/versions.ts";

/** The stable version is in "/search.json"; each other version has its own file. */
export const getStaticPaths = (() =>
	versions
		.filter(({ folder }) => folder)
		.map((version) => ({
			params: { version: version.folder },
			props: { version },
		}))) satisfies GetStaticPaths;

export const GET: APIRoute<{ version: Version }> = async ({ props }) =>
	Response.json(await getSearchPages(props.version));
