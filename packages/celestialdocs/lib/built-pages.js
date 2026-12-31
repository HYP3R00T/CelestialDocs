import { existsSync, statSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { changeAddresses } from "./base.js";
import { canDraw, drawSocialImage } from "./social-image.js";

/** Where the pictures for link previews are, after the folder of the website. */
export const imageFolder = "/social/";

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** @param {string} text */
const decode = (text) =>
	text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, number, hex, name) =>
		name
			? (entities[/** @type {keyof typeof entities} */ (name)] ?? all)
			: String.fromCodePoint(
					number ? Number(number) : Number.parseInt(hex, 16),
				),
	);

/**
 * What a finished page says about itself, for the sitemap and its picture.
 *
 * @param {string} html
 */
export function describePage(html) {
	const meta = (/** @type {string} */ name) => {
		const [, value] =
			html.match(
				new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`),
			) ?? [];
		return value === undefined ? undefined : decode(value);
	};
	return {
		title: meta("og:title") ?? "",
		description: meta("og:description"),
		label: meta("article:section"),
		image: meta("og:image"),
		modified: meta("article:modified_time"),
		isHidden: meta("robots")?.includes("noindex") ?? false,
		canonical: decode(
			html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? "",
		),
	};
}

/**
 * Finishes the pages of a build: links lead straight to the address that the
 * host uses, and every page gets its picture.
 *
 * @param {object} options
 * @param {string} options.folder The finished website.
 * @param {string} options.base The folder of its address, such as "/project".
 * @param {string} [options.origin] Such as "https://example.com".
 * @param {import("./social-image.js").Look} options.look
 * @param {string} [options.sharp] Where the tool for images is.
 * @param {(message: string) => void} options.warn
 */
export async function finishPages(options) {
	const { folder, base, origin, look, sharp, warn } = options;
	const names = await readdir(folder, { recursive: true });
	const files = names.filter((name) => name.endsWith(".html"));

	/** @type {Map<string, "file" | "page" | undefined>} */
	const known = new Map();
	/** What an address of the website leads to. @param {string} address */
	const kindOf = (address) => {
		const [place] = address.split(/[?#]/);
		if (!known.has(place)) {
			let file = path.join(folder, place.slice(base.length));
			try {
				file = path.join(folder, decodeURI(place.slice(base.length)));
			} catch {}
			known.set(
				place,
				existsSync(path.join(file, "index.html"))
					? "page"
					: existsSync(file) && statSync(file).isFile()
						? "file"
						: undefined,
			);
		}
		return known.get(place);
	};
	const isOwn = (/** @type {string} */ address) =>
		/^\/(?!\/)/.test(address) && `${address}/`.startsWith(`${base}/`);

	/** @type {Map<string, string>} */
	const broken = new Map();
	/** @type {Map<string, ReturnType<typeof describePage>>} */
	const images = new Map();
	const start = `${origin}${base}${imageFolder}`;

	for (const name of files) {
		const file = path.join(folder, name);
		const html = await readFile(file, "utf8");
		// Hosts send people from "/docs" to "/docs/", so leave out that detour.
		const direct = changeAddresses(html, (address) =>
			isOwn(address) && kindOf(address) === "page"
				? address.replace(/^([^?#]*[^/?#])(?=[?#]|$)/, "$1/")
				: address,
		);
		if (direct !== html) await writeFile(file, direct);

		const page = describePage(html);
		const address = `/${name.split(path.sep).join("/")}`.replace(
			/\/index\.html$/,
			"",
		);
		if (page.image?.startsWith(start)) {
			images.set(page.image.slice(start.length), page);
		} else if (origin && page.image?.startsWith(`${origin}${base}/`)) {
			const image = page.image.slice(origin.length);
			if (!kindOf(image)) {
				warn(
					`The preview image "${image}" of the page "${address || "/"}" doesn't exist. Put the file in "public".`,
				);
			}
		}
		// People rarely repair the links of old versions, so don't list them.
		if (page.isHidden) continue;
		for (const [, link] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
			const target = decode(link);
			if (isOwn(target) && !kindOf(target)) {
				broken.set(target, address || "/");
			}
		}
	}

	if (broken.size > 0) {
		const list = [...broken].map(([to, from]) => `  ${to}, in ${from}`);
		const more = list.length - 10;
		warn(
			`These links lead nowhere:\n${list.slice(0, 10).join("\n")}${more > 0 ? `\n  and ${more} more` : ""}\nIf a page has moved, add its old address to "redirects" in the config.`,
		);
	}
	if (images.size === 0 || !sharp) return;

	const without = [...images.values()].filter(({ title }) => !canDraw(title));
	if (without.length > 0) {
		warn(
			`The preview images of ${without.length} ${without.length === 1 ? "page" : "pages"} show the name of the website and not the title, because our font lacks some letters, such as in "${without[0].title}". Set "image" in the config or in the page to use your own.`,
		);
	}
	const queue = [...images];
	const work = async () => {
		for (let next = queue.pop(); next; next = queue.pop()) {
			const [name, page] = next;
			const file = path.join(folder, imageFolder, decodeURI(name));
			await mkdir(path.dirname(file), { recursive: true });
			await writeFile(file, await toPng(page, look, sharp));
		}
	};
	await Promise.all(Array.from({ length: availableParallelism() }, work));
}

/**
 * @param {{ title: string, description?: string, label?: string }} page
 * @param {import("./social-image.js").Look} look
 * @param {string} sharp
 */
export async function toPng(page, look, sharp) {
	/** @type {{ default: (input: Buffer) => { png: (options: object) => { toBuffer: () => Promise<Buffer> } } }} */
	const { default: open } = await import(sharp);
	return open(Buffer.from(drawSocialImage(page, look)))
		.png({ palette: true, colours: 64 })
		.toBuffer();
}
