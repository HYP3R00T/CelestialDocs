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
 * Puts each code block in a figure with its buttons, styled in `prose.css`.
 * A `title="file.ts"` from the code fence and shell commands get a caption, and
 * one-line commands get a prompt.
 *
 * @type {import("astro").ShikiConfig["transformers"]}
 */
export const transformers = [
	indent,
	{
		name: "celestialdocs:code-blocks",
		root(root) {
			const [pre] = root.children;
			if (pre?.type !== "element") return;

			const title = this.options.meta?.__raw?.match(/title="([^"]+)"/)?.[1];
			const isShell = ["sh", "bash", "shell"].includes(this.options.lang);
			const isTerminal = isShell && !title;
			if (isShell && !this.source.trim().includes("\n")) {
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
