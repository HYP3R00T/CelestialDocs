import type { IconName } from "../integration/types.ts";

/** A line of a file tree. Names and comments are HTML, as Markdown wrote them. */
export interface FileEntry {
	name: string;
	comment: string;
	icon?: IconName;
	isFolder: boolean;
	/** Written in bold, to point it out. */
	isMarked: boolean;
	/** "..." stands for files that the tree leaves out. */
	isPlaceholder: boolean;
	files: FileEntry[];
}

const kinds: [RegExp, IconName][] = [
	[/\.(mdx?|txt|rst|adoc)$|^(readme|license|changelog)/i, "document-text"],
	[/\.(svg|png|jpe?g|gif|webp|avif|ico)$/i, "document-image"],
	[
		/\.config\.\w+$|\.(json|jsonc|ya?ml|toml|ini|env)$|^\./i,
		"document-settings",
	],
	[
		/\.(astro|vue|svelte|html?|css|scss|[cm]?[jt]sx?|py|rb|rs|go|java|kt|php|sh|c|h|cpp|cs|swift|sql)$/i,
		"document-code",
	],
];

/** The first word of a line, with what is in tags as a whole: `<code>a b</code>/`. */
const firstWord = /^(?:<(\w+)\b[^>]*>[\s\S]*?<\/\1>|[^\s<])+/;

function readLine(html: string, files: FileEntry[]): FileEntry {
	const text = html.replace(/<\/?p\b[^>]*>/g, "").trim();
	const [first = ""] = text.match(firstWord) ?? [];
	const name = first.replace(/<\/?(?:strong|code)\b[^>]*>/g, "");
	const isPlaceholder = name === "..." || name === "…";
	const isFolder = !isPlaceholder && (name.endsWith("/") || files.length > 0);
	return {
		name,
		comment: text.slice(first.length).trim(),
		icon: isPlaceholder
			? undefined
			: isFolder
				? "folder"
				: (kinds.find(([pattern]) => pattern.test(name))?.[1] ?? "document"),
		isFolder,
		isMarked: first.includes("<strong"),
		isPlaceholder,
		files,
	};
}

/** Reads the files and folders from the HTML of a Markdown list. */
export function readFileTree(html: string): FileEntry[] {
	const root = { text: "", files: [] as FileEntry[] };
	const open = [root];
	let at = 0;
	for (const { 0: tag, index } of html.matchAll(
		/<(\/?)li\b[^>]*>|<\/?ul\b[^>]*>/g,
	)) {
		open[open.length - 1].text += html.slice(at, index);
		at = index + tag.length;
		if (tag.startsWith("<li")) open.push({ text: "", files: [] });
		else if (tag === "</li>") {
			const line = open.pop();
			if (line)
				open[open.length - 1].files.push(readLine(line.text, line.files));
		}
	}
	return root.files;
}
