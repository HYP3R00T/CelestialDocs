/** @typedef {NonNullable<import("astro").ShikiConfig["transformers"]>[number]} Transformer */
/** @typedef {Parameters<NonNullable<Transformer["pre"]>>[0]} Element */

/**
 * @param {string} tagName
 * @param {Record<string, string>} properties
 * @param {Element["children"]} children
 * @returns {Element}
 */
const element = (tagName, properties, ...children) => ({
	type: "element",
	tagName,
	properties,
	children,
});

/** @param {string} value @returns {Element["children"][number]} */
const text = (value) => ({ type: "text", value });

/** @param {string} name */
const glyph = (name) =>
	element("span", {
		class: "glyph",
		"data-glyph": name,
		"aria-hidden": "true",
	});

/**
 * Tells the styles how far each line is indented, so that a long line continues
 * further in than it starts. See "wrapped" in `global.css`.
 *
 * @type {Transformer}
 */
export const indent = {
	name: "celestialdocs:indent",
	line(node, line) {
		const text = this.source.split("\n")[line - 1] ?? "";
		const space = text.match(/^\s*/)?.[0].replaceAll("\t", " ".repeat(4)) ?? "";
		if (space) node.properties.style = `--indent: ${space.length}`;
	},
};

/**
 * What the first line of a code block asks for: `{2,4-6}` highlights lines, and
 * `/word/` every place with that text. A slash in the text is written `\/`.
 * `numbers` shows line numbers, and `numbers=42` starts them at 42.
 *
 * @param {string} [meta]
 */
export function readMeta(meta = "") {
	/** @type {string[]} */
	const words = [];
	const rest = meta
		// A file name can have braces and slashes too.
		.replace(/(?<!\S)(?!numbers=)\w+="[^"]*"/g, "")
		.replace(/(?<!\S)\/((?:\\.|[^\\/])+)\/(?!\S)/g, (_, word) => {
			words.push(word.replaceAll("\\/", "/"));
			return "";
		});
	/** @type {Set<number>} */
	const lines = new Set();
	for (const [, list] of rest.matchAll(/\{([\d\s,-]+)\}/g)) {
		for (const part of list.split(",")) {
			const [from, to = from] = part.split("-").map(Number);
			for (let line = from; line <= to; line++) lines.add(line);
		}
	}
	const [numbers, value] = rest.match(/(?<!\S)numbers(?:=(\S*))?(?!\S)/) ?? [];
	const first = value?.replace(/^"(.*)"$/, "$1") ?? "1";
	if (numbers && !/^\d{1,9}$/.test(first)) {
		throw new Error(
			`A code block has "${numbers}". Write "numbers" to count from 1, or a whole number to start there, such as "numbers=42".`,
		);
	}
	return { lines, words, start: numbers ? Number(first) : undefined };
}

/**
 * Marks the lines and words that the first line of a code block names, see
 * "is-marked" in `global.css`. The text of the code stays the same.
 *
 * @type {Transformer}
 */
export const marks = {
	name: "celestialdocs:marks",
	preprocess(code, options) {
		const { words } = readMeta(options.meta?.__raw);
		/** @type {{ start: number, end: number }[]} */
		const found = [];
		// Longer words first, because marks can't overlap.
		for (const word of words.sort((a, b) => b.length - a.length)) {
			let start = code.indexOf(word);
			while (start >= 0) {
				const place = { start, end: start + word.length };
				if (
					!found.some(
						({ start, end }) => place.start < end && start < place.end,
					)
				)
					found.push(place);
				start = code.indexOf(word, place.end);
			}
		}
		if (found.length === 0) return;
		options.decorations = [
			...(options.decorations ?? []),
			...found.map((place) => ({ ...place, tagName: "mark" })),
		];
	},
	line(node, line) {
		// Lines are named by the number that people see beside them.
		const { lines, start = 1 } = readMeta(this.options.meta?.__raw);
		if (lines.has(start + line - 1)) this.addClassToHast(node, "is-marked");
	},
};

/**
 * Gives each line its number, for "numbered" in `global.css`. It is not in the
 * text, so nobody selects or copies it.
 *
 * @type {Transformer}
 */
export const numbers = {
	name: "celestialdocs:numbers",
	line(node, line) {
		const { start } = readMeta(this.options.meta?.__raw);
		if (start !== undefined)
			node.properties["data-number"] = String(start + line - 1);
	},
	pre(node) {
		const { start } = readMeta(this.options.meta?.__raw);
		if (start === undefined) return;
		const last = String(start + this.lines.length - 1);
		this.addClassToHast(node, "numbered");
		node.properties.style = `${node.properties.style ?? ""};--digits:${last.length}`;
	},
};

/**
 * Puts each code block in a figure with its buttons, styled in `prose.css`.
 * A `title="file.ts"` from the code fence and shell commands get a caption, and
 * one-line commands get a prompt, unless a number is in its place.
 *
 * @type {import("astro").ShikiConfig["transformers"]}
 */
export const transformers = [
	indent,
	marks,
	numbers,
	{
		name: "celestialdocs:code-blocks",
		root(root) {
			const [pre] = root.children;
			if (pre?.type !== "element") return;

			const title = this.options.meta?.__raw?.match(
				/(?<!\S)title="([^"]+)"/,
			)?.[1];
			const isShell = ["sh", "bash", "shell"].includes(this.options.lang);
			const isTerminal = isShell && !title;
			const { start } = readMeta(this.options.meta?.__raw);
			if (
				isShell &&
				start === undefined &&
				!this.source.trim().includes("\n")
			) {
				pre.properties["data-prompt"] = "";
			}

			const wrap = element(
				"button",
				{
					type: "button",
					class: "code-button",
					"data-wrap-code": "",
					"aria-label": "Don't wrap lines",
					hidden: "",
				},
				glyph("wrap"),
			);
			const label = isTerminal
				? [element("span", { "data-copy-label": "" }, text("Copy"))]
				: [];
			const copy = element(
				"button",
				{
					type: "button",
					class: "code-button",
					"data-copy-code": "",
					"aria-label": "Copy code",
				},
				glyph("copy"),
				...label,
			);
			const actions = element("span", { class: "code-actions" }, wrap, copy);
			const caption =
				(title || isTerminal) &&
				element(
					"figcaption",
					{},
					element(
						"span",
						{ class: "code-tile" },
						glyph(isShell ? "terminal" : "file"),
					),
					element("span", { class: "code-title" }, text(title ?? "Terminal")),
					actions,
				);
			root.children = [
				element(
					"figure",
					{
						class: isTerminal
							? "code-block wrapped is-terminal"
							: "code-block wrapped",
					},
					...(caption ? [caption, pre] : [pre, actions]),
				),
			];
		},
	},
];
