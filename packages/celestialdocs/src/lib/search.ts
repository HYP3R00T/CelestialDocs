import { getCollection } from "astro:content";
import { docHref, type Version, versionOf } from "./docs.ts";

export interface SearchPage {
	title: string;
	description: string;
	href: string;
	headings: string[];
	text: string;
}

/** Reduces Markdown to the words a reader would search for. */
function toText(markdown: string) {
	return (
		markdown
			// What a page imports, before its text starts.
			.replace(/^(?:\s*import .*\n)+/, "")
			// The words in an example are not about the page.
			.replace(/^(`{3,})astro .*\bpreview\b[\s\S]*?^\1$/gm, "")
			.replace(/^```.*$/gm, "")
			.replace(/^#{1,6} /gm, "")
			.replace(/<\/?[A-Z][^>]*>/g, "")
			.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
			.replace(/-{3,}/g, "")
			.replace(/[*`|]/g, "")
			.replace(/\s+/g, " ")
			.trim()
	);
}

/** The pages of one version, so that results stay within it. */
export async function getSearchPages(version?: Version): Promise<SearchPage[]> {
	const docs = await getCollection(
		"docs",
		({ id }) => versionOf(id) === version,
	);
	return docs.map((doc) => {
		const body = doc.body ?? "";
		return {
			title: doc.data.title,
			description: doc.data.description,
			href: docHref(doc.id),
			headings: [...body.matchAll(/^#{2,3} (.+)$/gm)].map(([, text]) => text),
			text: toText(body),
		};
	});
}
