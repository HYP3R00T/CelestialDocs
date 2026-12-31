import type { Doc } from "./docs.ts";

const fence = /^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[`~]*[ \t]*$/;
const statement = /^import\s(?:[^"'\n]|\n(?!\n))*["'][^"'\n]+["'];?[ \t]*\n?/;
/** An export in MDX, up to the next empty line, and a comment. */
const hidden =
	/^export\s[\s\S]*?(?=\n[ \t]*\n|(?![\s\S]))|\{\/\*[\s\S]*?\*\/\}/;

/** What is in braces can have braces inside, such as a list of objects. */
const braces = [1, 2, 3, 4, 5].reduce(
	(inner) => `\\{(?:[^{}]|${inner})*\\}`,
	"\\{[^{}]*\\}",
);
const component = new RegExp(
	`<(?<end>/?)(?<name>[A-Z][\\w.]*)(?<options>(?:"[^"]*"|'[^']*'|${braces}|[^"'{}<>])*)>`,
);
const inlineCode =
	/(?<!`)(?<ticks>`+)(?!`)(?:(?!\n\s*\n)[\s\S])*?[^`]\k<ticks>(?!`)/;
/** What pages in MDX have besides text. Code matches as a whole, because nothing in it counts. */
const parts = new RegExp(
	`${fence.source}|${inlineCode.source}|${statement.source}|${hidden.source}`,
	"gm",
);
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

/** What a component says that has no text inside: its name for people, if it has one. */
const ownWords = (option: (name: string) => string | undefined) => {
	const name = option("label") ?? option("title") ?? option("alt");
	return name ? `*${name}*` : "";
};

const optionsOf = (options: string) => (name: string) =>
	options.match(new RegExp(`(?:^|\\s)${name}=\\{?(["'])(.*?)\\1`, "s"))?.[2];

/** Turns components into Markdown with the same words. */
export function withoutComponents(markdown: string): string {
	let result = "";
	let at = 0;
	let open:
		| { name: string; options: string; from: number; depth: number }
		| undefined;
	for (const { 0: piece, index, groups } of markdown.matchAll(pieces)) {
		const { name, end, options = "" } = groups ?? {};
		if (!name) continue;
		if (options.endsWith("/")) {
			if (open) continue;
			const option = optionsOf(options);
			result += markdown.slice(at, index);
			result += words[name]?.("", option) ?? ownWords(option);
			at = index + piece.length;
			continue;
		}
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
		const said = words[name]?.(text.trim(), optionsOf(settings));
		// In a step, every line has to stay as far in as the first.
		const space = result.match(/(?:^|\n)([ \t]*)$/)?.[1] ?? "";
		result += (said ?? text.trim()).replace(/\n(?=.)/g, `\n${space}`);
		at = index + piece.length;
		open = undefined;
	}
	return result + markdown.slice(at);
}

const isCode = (part: string) => /^[ \t]*[`~]/.test(part);

/** The text of a page as Markdown, without imports and components. */
export function toMarkdown(doc: Pick<Doc, "body" | "filePath">) {
	const body = doc.body ?? "";
	if (!doc.filePath?.endsWith(".mdx")) return body;
	const text = body.replace(parts, (part) => (isCode(part) ? part : ""));
	// What is left out leaves empty lines behind.
	return withoutComponents(text)
		.replace(
			new RegExp(`${fence.source}|\\n(?:[ \\t]*\\n){2,}`, "gm"),
			(part) => (isCode(part) ? part : "\n\n"),
		)
		.trimStart();
}

/** Leaves only the language and the title of code blocks, without what is about their look. */
export const plainFences = (markdown: string) =>
	markdown.replace(new RegExp(fence.source, "gm"), (block) =>
		block.replace(
			/^([ \t]*(?:`{3,}|~{3,})[^\s`]*)[^\n]*/,
			(line, start) => start + (line.match(/ title="[^"]*"/)?.[0] ?? ""),
		),
	);

/** Changes the addresses of links and images in Markdown, but not in code. */
export const changeLinks = (
	markdown: string,
	change: (address: string) => string,
) =>
	markdown.replace(
		new RegExp(
			`${fence.source}|${inlineCode.source}|(\\]\\()(\\/[^)\\s]*)`,
			"gm",
		),
		(part, ...found) => {
			const [before, address] = found.slice(3, 5);
			return before ? before + change(address) : part;
		},
	);
