import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { docHref } from "../lib/docs.ts";

export interface SearchPage {
	title: string;
	description: string;
	href: string;
	headings: string[];
	text: string;
}

/** Reduces Markdown to the words a reader would search for. */
function toText(markdown: string) {
	return markdown
		.replace(/^```.*$/gm, "")
		.replace(/^#{1,6} /gm, "")
		.replace(/<\/?[A-Z][^>]*>/g, "")
		.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
		.replace(/-{3,}/g, "")
		.replace(/[*`|]/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

export const GET: APIRoute = async () => {
	const pages: SearchPage[] = (await getCollection("docs")).map((doc) => {
		const body = doc.body ?? "";
		return {
			title: doc.data.title,
			description: doc.data.description,
			href: docHref(doc.id),
			headings: [...body.matchAll(/^#{2,3} (.+)$/gm)].map(([, text]) => text),
			text: toText(body),
		};
	});
	return Response.json(pages);
};
