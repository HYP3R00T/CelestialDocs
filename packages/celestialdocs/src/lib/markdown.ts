import { withBase } from "../../lib/base.js";
import type { Doc } from "./docs.ts";

const fence = /^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[`~]*[ \t]*$/;
const statement = /^import\s(?:[^"'\n]|\n(?!\n))*["'][^"'\n]+["'];?[ \t]*\n?/;
const parts = new RegExp(`${fence.source}|${statement.source}`, "gm");

const component =
	/<(?<end>\/?)(?<name>Badge|Callout|CardGrid|Card|FileTree|Steps|Tabs|Tab)\b(?<options>(?:"[^"]*"|'[^']*'|\{[^{}]*\}|[^"'{}<>])*)>/;
const inlineCode =
	/(?<!`)(?<ticks>`+)(?!`)(?:(?!\n\s*\n)[\s\S])*?[^`]\k<ticks>(?!`)/;
/** Components, and code as a whole, because what looks like one there isn't. */
const pieces = new RegExp(
	`${fence.source}|${inlineCode.source}|${component.source}`,
	"gm",
);

const quote = (text: string) =>
	text.replace(/^(?=.)/gm, "> ").replace(/^$/gm, ">");

/** What each component says, in Markdown. Those that only change the look are left out. */
const words: Record<
	string,
	(text: string, option: (name: string) => string | undefined) => string
> = {
	Badge: (text) => `(${text})`,
	Callout: (text, option) => {
		const type = option("type") ?? "note";
		const name = type.charAt(0).toUpperCase() + type.slice(1);
		const title = option("title");
		return quote(`**${title ? `${name}: ${title}` : name}**\n\n${text}`);
	},
	Card: (text, option) => {
		const title = option("title") ?? "";
		const href = option("href");
		const name = href ? `[${title}](${href})` : `**${title}**`;
		return `- ${name}${text && ": "}${text.replace(/\n(?=.)/g, "\n  ")}`;
	},
	Tab: (text, option) => `**${option("label")}**\n\n${text}\n`,
};

/** Takes away the spaces and tabs that every line starts with. */
function dedent(text: string) {
	const spaces = text
		.split("\n")
		.slice(1)
		.filter((line) => line.trim())
		.map((line) => line.match(/^[ \t]*/)?.[0] ?? "");
	const shortest = spaces.sort((a, b) => a.length - b.length)[0] ?? "";
	return text.replaceAll(`\n${shortest}`, "\n").trim();
}

/** Turns the components that need no import into Markdown with the same words. */
export function withoutComponents(markdown: string): string {
	let result = "";
	let at = 0;
	let open:
		| { name: string; options: string; from: number; depth: number }
		| undefined;
	for (const { 0: piece, index, groups } of markdown.matchAll(pieces)) {
		const { name, end, options = "" } = groups ?? {};
		if (!name || options.endsWith("/")) continue;
		if (!open) {
			if (end) continue;
			result += markdown.slice(at, index);
			at = index;
			open = { name, options, from: index + piece.length, depth: 1 };
			continue;
		}
		if (name !== open.name) continue;
		open.depth += end ? -1 : 1;
		if (open.depth > 0) continue;

		const settings = open.options;
		const text = withoutComponents(dedent(markdown.slice(open.from, index)));
		const said = words[name]?.(
			text.trim(),
			(option) =>
				settings.match(new RegExp(`\\b${option}=\\{?["']([^"']*)["']`))?.[1],
		);
		// In a step, every line has to stay as far in as the first.
		const space = result.match(/(?:^|\n)([ \t]*)$/)?.[1] ?? "";
		result += (said ?? text.trim()).replace(/\n(?=.)/g, `\n${space}`);
		at = index + piece.length;
		open = undefined;
	}
	return result + markdown.slice(at);
}

/** The text of a page as Markdown, without imports and components. */
export function toMarkdown(doc: Doc) {
	const body = doc.body ?? "";
	if (!doc.filePath?.endsWith(".mdx")) return body;
	return withoutComponents(
		body.replace(parts, (part) => (part.startsWith("import") ? "" : part)),
	).trimStart();
}

/** Adds the folder of the website to the links in Markdown, but not in code. */
export const addBaseToLinks = (markdown: string) =>
	markdown.replace(
		new RegExp(`${fence.source}|(\\]\\()(\\/[^)\\s]*)`, "gm"),
		(part, _space, _fence, before, address) =>
			before ? before + withBase(address, import.meta.env.BASE_URL) : part,
	);
