import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const extensions = [".astro", ".mdx", ".md"];

/**
 * Whether a file in the `pages` folder has an address. As in Astro, names that
 * start with an underscore don't.
 *
 * @param {string} folder
 * @param {string} file
 */
export function isPage(folder, file) {
	const name = path.relative(folder, file);
	return (
		extensions.includes(path.extname(name)) &&
		!path.isAbsolute(name) &&
		!name.split(path.sep).some((part) => /^[_.]/.test(part))
	);
}

/**
 * The files that can be the home page, next to the config file.
 *
 * @param {string} root
 */
export const homeFiles = (root) =>
	extensions.map((extension) => path.join(root, `index${extension}`));

/**
 * Finds the pages that a project adds to the website: the home page next to the
 * config file, and those in the `pages` folder. Astro only renders its own files
 * as added routes, so the Markdown ones are listed apart.
 *
 * @param {string} root
 */
export function findPages(root) {
	const folder = path.join(root, "pages");
	/** @type {{ pattern: string, entrypoint: string }[]} */
	const astro = [];
	/** @type {{ address: string, file: string }[]} */
	const markdown = [];
	/** @type {Map<string, string>} */
	const addresses = new Map();
	const add = (/** @type {string} */ address, /** @type {string} */ file) => {
		const other = addresses.get(address);
		if (other) {
			const names = [other, file].map((name) => path.relative(root, name));
			throw new Error(
				`${names.join(" and ")} have the same address, "/${address}". Rename or remove one of them.`,
			);
		}
		addresses.set(address, file);
		if (file.endsWith(".astro")) {
			astro.push({ pattern: `/${address}`, entrypoint: file });
		} else {
			markdown.push({ address, file });
		}
	};

	for (const file of homeFiles(root)) if (existsSync(file)) add("", file);

	const names = existsSync(folder)
		? readdirSync(folder, { recursive: true, encoding: "utf8" }).sort()
		: [];
	for (const name of names) {
		const file = path.join(folder, name);
		if (!isPage(folder, file)) continue;
		const address = name
			.slice(0, -path.extname(name).length)
			.split(path.sep)
			.join("/")
			.replace(/(^|\/)index$/, "");
		add(address, file);
	}
	return { astro, markdown, addresses };
}
