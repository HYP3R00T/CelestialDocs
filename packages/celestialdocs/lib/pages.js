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
 * Finds the pages that a project adds to the website. Astro only renders its
 * own files as added routes, so the Markdown ones are listed apart.
 *
 * @param {string} folder
 */
export function findPages(folder) {
	/** @type {{ pattern: string, entrypoint: string }[]} */
	const astro = [];
	/** @type {{ address: string, file: string }[]} */
	const markdown = [];
	/** @type {Set<string>} */
	const addresses = new Set();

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
		if (addresses.has(address)) {
			throw new Error(
				`Two files in "pages" have the address "/${address}". Rename or remove one of them.`,
			);
		}
		addresses.add(address);
		if (name.endsWith(".astro")) {
			astro.push({ pattern: `/${address}`, entrypoint: file });
		} else {
			markdown.push({ address, file });
		}
	}
	return { astro, markdown, addresses };
}
