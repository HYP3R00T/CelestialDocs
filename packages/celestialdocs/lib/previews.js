import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * @typedef {object} Preview
 * @property {string} language "astro", or "mdx" and "md" for a part of a page.
 * @property {string} code What is between the fences, as written.
 * @property {number} line The line of the opening fence, counted from 1.
 * @property {number} length How many lines the block takes, with its fences.
 * @property {string} title The heading above it, or its own `title`.
 * @property {number} [height] The height at full size, in pixels.
 * @property {boolean} small For one component: close to its real size, with
 * space around it, and not at the width of a computer.
 * @property {string} meta What follows the language, such as "preview {2}".
 */

/**
 * Finds the code blocks marked with "preview", such as ` ```astro preview ` and
 * ` ```mdx preview `.
 *
 * @param {string} markdown
 * @returns {Preview[]}
 */
export function findPreviews(markdown) {
	const lines = markdown.split(/\r?\n/);
	/** @type {Preview[]} */
	const previews = [];
	let heading = "";
	for (let index = 0; index < lines.length; index++) {
		heading = lines[index].match(/^#{1,6} +(.+?)\s*$/)?.[1] ?? heading;
		const open = lines[index].match(/^(\s*)(`{3,}|~{3,})(.*)$/);
		if (!open) continue;
		const [, space, fence, info] = open;
		const isEnd = (/** @type {string} */ line) => {
			const text = line.trim();
			return text.length >= fence.length && !text.replaceAll(fence[0], "");
		};
		const start = index;
		do index++;
		while (index < lines.length && !isEnd(lines[index]));

		const [language, ...options] = info.trim().split(/\s+/);
		if (!languages.includes(language) || !options.includes("preview")) continue;
		const height = info.match(/\bheight=(\d+)/)?.[1];
		previews.push({
			language,
			code: lines
				.slice(start + 1, index)
				.map((line) =>
					line.startsWith(space) ? line.slice(space.length) : line,
				)
				.join("\n"),
			line: start + 1,
			length: index - start + 1,
			title: info.match(/title="([^"]+)"/)?.[1] ?? heading,
			height: height ? Number(height) : undefined,
			small: options.includes("small"),
			meta: options.join(" "),
		});
	}
	return previews;
}

/** What can be a preview. */
const languages = ["astro", "mdx", "md"];

/** The end of the name that each example has as a file of its own. */
const suffix = /\.preview(\d+)\.(?:astro|mdx)$/;

/**
 * The name of an example as a file. Simple Markdown is MDX too.
 *
 * @param {string} file
 * @param {string} language
 * @param {number} index
 */
const toFile = (file, language, index) =>
	`${file}.preview${index + 1}.${language === "astro" ? "astro" : "mdx"}`;

/**
 * Shows the examples in a project's Markdown. Each one is a small file that only
 * exists in memory. Astro examples have a page of their own for the preview, at
 * the width of a computer. Markdown is a part of the page that it is in.
 *
 * @param {object} options
 * @param {string} options.contentDir
 * @param {string} options.versionsDir
 * @param {string} options.pagesDir
 * @param {string[]} options.homes The files that can be the home page. The
 * relative imports of an example start there.
 * @returns {import("vite").Plugin[]}
 */
export function previews({ contentDir, versionsDir, pagesDir, homes }) {
	const list = "\0virtual:celestialdocs/previews";
	const slashed = (/** @type {string} */ file) => file.replaceAll("\\", "/");

	/** The address of an example, after "/previews/". */
	const toId = (/** @type {string} */ file, /** @type {number} */ index) => {
		const folder = [
			contentDir,
			versionsDir,
			pagesDir,
			path.dirname(homes[0]),
		].find((folder) => path.normalize(file).startsWith(folder + path.sep));
		if (!folder) return;
		const name = slashed(path.relative(folder, file)).replace(/\.mdx$/, "");
		return `${name.replace(/[^\w./-]+/g, "-")}-${index + 1}`;
	};

	const findAll = () => {
		const files = [contentDir, versionsDir, pagesDir]
			.filter((folder) => existsSync(folder))
			.flatMap((folder) =>
				readdirSync(folder, { recursive: true, encoding: "utf8" })
					.sort()
					.map((name) => path.join(folder, name)),
			);
		const markdown = [
			...new Set([...homes.filter((file) => existsSync(file)), ...files]),
		];
		return markdown
			.filter((file) => file.endsWith(".mdx"))
			.flatMap((file) =>
				findPreviews(readFileSync(file, "utf8")).flatMap(
					({ language, title, small }, index) =>
						language === "astro"
							? {
									id: toId(file, index),
									title,
									small,
									module: slashed(toFile(file, language, index)),
								}
							: [],
				),
			);
	};

	/** @param {string} id */
	const parse = (id) => {
		const match = id.match(suffix);
		if (!match) return;
		const file = id.slice(0, match.index);
		if (!file.endsWith(".mdx")) return;
		const found = findPreviews(readFileSync(file, "utf8"));
		return found[Number(match[1]) - 1];
	};

	return [
		{
			name: "celestialdocs:previews",
			enforce: "pre",
			resolveId(id, importer, options) {
				if (id === list.slice(1)) return list;
				if (suffix.test(id)) return id;
				if (id.startsWith(".") && importer && suffix.test(importer)) {
					const from = homes[0];
					return this.resolve(id, from, { ...options, skipSelf: true });
				}
			},
			load(id) {
				if (id === list) {
					const items = findAll().map(
						({ module, ...item }) =>
							`{ ...${JSON.stringify(item)}, load: () => import(${JSON.stringify(module)}) }`,
					);
					return `export default [${items.join(",\n")}];`;
				}
				const preview = parse(id);
				// Starts at the same line as in the Markdown, so that an error has
				// the right line number.
				return preview && "\n".repeat(preview.line) + preview.code;
			},
			transform(code, id) {
				if (!id.endsWith(".mdx")) return;
				const found = findPreviews(code);
				if (found.length === 0) return;
				if (suffix.test(id)) {
					throw new Error(
						'A preview can\'t have another one inside. Take away the word "preview" from one of the two code blocks.',
					);
				}
				const lines = code.split("\n");
				/** @type {string[]} */
				const imports = [];
				for (const [index, { line, length, ...preview }] of [
					...found.entries(),
				].reverse()) {
					const props = { id: toId(id, index), ...preview };
					const space = lines[line - 1].match(/^\s*/)?.[0] ?? "";
					let example = "";
					if (preview.language !== "astro") {
						const name = `CelestialExample${index + 1}`;
						const file = slashed(toFile(id, preview.language, index));
						imports.push(`import ${name} from ${JSON.stringify(file)};`);
						example = `<${name} components={props.components} />`;
					}
					// The empty lines keep the line numbers right in other errors.
					lines.splice(
						line - 1,
						length,
						`${space}<CodePreview {...${JSON.stringify(props)}}>${example}</CodePreview>`,
						...Array(length - 1).fill(""),
					);
				}
				if (imports.length > 0) lines.push("", ...imports);
				return { code: lines.join("\n"), map: null };
			},
			hotUpdate({ file, modules }) {
				if (!file.endsWith(".mdx")) return;
				const graph = this.environment.moduleGraph;
				const examples = [...graph.idToModuleMap.values()].filter(
					({ id }) => id === list || id?.startsWith(`${file}.preview`),
				);
				if (examples.length === 0) return;
				for (const example of examples) graph.invalidateModule(example);
				return [...modules, ...examples];
			},
		},
	];
}
