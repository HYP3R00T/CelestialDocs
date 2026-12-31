import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import type { Doc } from "../../lib/docs.ts";
import { addBaseToLinks, toMarkdown } from "../../lib/markdown.ts";

/** Each page's source as Markdown, for the "Copy page" button and for AI tools. */
export const getStaticPaths = (async () => {
	const docs = await getCollection("docs");
	return docs.map((doc) => ({ params: { slug: doc.id }, props: { doc } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ doc: Doc }> = ({ props: { doc } }) =>
	new Response(
		`# ${doc.data.title}\n\n${doc.data.description}\n\n${addBaseToLinks(toMarkdown(doc)).trim()}\n`,
		{ headers: { "Content-Type": "text/markdown; charset=utf-8" } },
	);
