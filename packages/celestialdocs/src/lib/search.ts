import { getCollection } from "astro:content";
import { withBase } from "../integration/base.js";
import { docHref, type Version, versionOf } from "./docs.ts";
import { toMarkdown } from "./markdown.ts";

export interface SearchPage {
	title: string;
	description: string;
	href: string;
	headings: string[];
	text: string;
}

/** A heading in an example is not one of the page. */
const withoutCode = (markdown: string) =>
	markdown.replace(
		/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm,
		"",
	);

/** Reduces Markdown to the words a reader would search for. */
function toText(markdown: string) {
	return (
		markdown
			// The words in an example are not about the page.
			.replace(/^(`{3,})astro .*\bpreview\b[\s\S]*?^\1$/gm, "")
			.replace(/^[ \t]*`{3,}.*$/gm, "")
			.replace(/^[ \t]*(?:#{1,6} |>)/gm, "")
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
		const body = toMarkdown(doc);
		return {
			title: doc.data.title,
			description: doc.data.description,
			href: withBase(docHref(doc.id), import.meta.env.BASE_URL),
			headings: [...withoutCode(body).matchAll(/^#{2,3} (.+)$/gm)].map(
				([, text]) => text,
			),
			text: toText(body),
		};
	});
}
