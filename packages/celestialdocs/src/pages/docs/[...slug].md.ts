import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { pageMarkdown } from "../../lib/ai.ts";
import type { Doc } from "../../lib/docs.ts";

/** Each page's source as Markdown, for the "Copy page" button and for AI tools. */
export const getStaticPaths = (async () => {
	const docs = await getCollection("docs");
	return docs.map((doc) => ({ params: { slug: doc.id }, props: { doc } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ doc: Doc }> = async ({ props: { doc }, site }) =>
	new Response(await pageMarkdown(doc, site), {
		headers: { "Content-Type": "text/markdown; charset=utf-8" },
	});
