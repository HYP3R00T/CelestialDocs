import { withBase } from "../../lib/base.js";
import type { Doc } from "./docs.ts";

const fence = /^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[`~]*[ \t]*$/;
const statement = /^import\s(?:[^"'\n]|\n(?!\n))*["'][^"'\n]+["'];?[ \t]*\n?/;
const parts = new RegExp(`${fence.source}|${statement.source}`, "gm");

/** The text of a page as Markdown, without what it imports. */
export function toMarkdown(doc: Doc) {
	const body = doc.body ?? "";
	if (!doc.filePath?.endsWith(".mdx")) return body;
	return body
		.replace(parts, (part) => (part.startsWith("import") ? "" : part))
		.trimStart();
}

/** Adds the folder of the website to the links in Markdown, but not in code. */
export const addBaseToLinks = (markdown: string) =>
	markdown.replace(
		new RegExp(`${fence.source}|(\\]\\()(\\/[^)\\s]*)`, "gm"),
		(part, _space, _fence, before, address) =>
			before ? before + withBase(address, import.meta.env.BASE_URL) : part,
	);
