import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * @typedef {{ body: string, width: number, height: number }} Drawing
 * @typedef {Map<string, Map<number, Drawing>>} IconSet The drawings of each icon, by their size.
 */

/** What other icon sets call them, to suggest the name that Fluent has. */
const otherNames = {
	bell: "alert",
	download: "arrow-download",
	email: "mail",
	external: "open",
	file: "document",
	gear: "settings",
	layers: "layer-diagonal",
	lightning: "flash",
	moon: "weather-moon",
	package: "box",
	palette: "color",
	pencil: "edit",
	sun: "weather-sunny",
	terminal: "window-console",
	trash: "delete",
	upload: "arrow-upload",
	user: "person",
	users: "people",
};

/** @type {Map<string, IconSet>} */
const loaded = new Map();

/**
 * Reads the Fluent icons. Each one is drawn for several sizes, filled and as an
 * outline. The filled ones have the plain name, such as "rocket", and the
 * outlines end with "-regular".
 *
 * @param {string} file The path of the set, in the format of Iconify.
 * @param {string} [own] The path of the folder with icons that Fluent doesn't have.
 * @returns {IconSet}
 */
export function loadIcons(file, own) {
	const known = loaded.get(file);
	if (known) return known;

	/** @type {{ icons: Record<string, { body: string, width?: number, height?: number }>, width: number, height: number }} */
	const { icons, width, height } = JSON.parse(readFileSync(file, "utf8"));
	/** @type {IconSet} */
	const set = new Map();
	for (const [id, icon] of Object.entries(icons)) {
		const match = id.match(/^(.+)-(\d+)-(filled|regular)$/);
		if (!match) continue;
		const name = match[3] === "filled" ? match[1] : `${match[1]}-regular`;
		const sizes = set.get(name) ?? new Map();
		sizes.set(Number(match[2]), { width, height, ...icon });
		set.set(name, sizes);
	}
	for (const name of own ? readdirSync(own) : []) {
		const [, box, body] =
			readFileSync(path.join(own ?? "", name), "utf8").match(
				/^<svg[^>]*viewBox="0 0 (\d+) \1"[^>]*>([\s\S]*)<\/svg>/,
			) ?? [];
		if (!body) continue;
		const drawing = { body, width: Number(box), height: Number(box) };
		set.set(name.replace(/\.svg$/, ""), new Map([[drawing.width, drawing]]));
	}
	loaded.set(file, set);
	return set;
}

/**
 * The drawing of an icon that was made for the size closest to `size`.
 *
 * @param {IconSet} icons
 * @param {string} name
 * @param {number} size In pixels.
 * @returns {Drawing}
 */
export function findIcon(icons, name, size) {
	const drawings = icons.get(name);
	if (!drawings) throw new Error(unknownIcon(icons, name));
	const [[, drawing]] = [...drawings].sort(
		([a], [b]) => Math.abs(a - size) - Math.abs(b - size) || b - a,
	);
	return drawing;
}

/**
 * Checks the icons in a config, wherever they are in it.
 *
 * @param {IconSet} icons
 * @param {unknown} value
 * @param {string} [place] Where the value is, such as `docs[0]`.
 */
export function checkIcons(icons, value, place = "") {
	if (typeof value !== "object" || value === null) return;
	for (const [key, child] of Object.entries(value)) {
		const at = Array.isArray(value)
			? `${place}[${key}]`
			: [place, key].filter(Boolean).join(".");
		if (key === "icon" && typeof child === "string" && !icons.has(child)) {
			throw new Error(`${at} in the config: ${unknownIcon(icons, child)}`);
		}
		checkIcons(icons, child, at);
	}
}

/** What to say about a name that isn't an icon, with the closest ones. */
export function unknownIcon(
	/** @type {IconSet} */ icons,
	/** @type {string} */ name,
) {
	const similar = findSimilar([...icons.keys()], String(name));
	return `Unknown icon "${name}". ${similar.length > 0 ? `Did you mean ${similar.join(", ")}? ` : ""}See https://icon-sets.iconify.design/fluent for all of them.`;
}

/**
 * @param {string[]} names
 * @param {string} name
 */
function findSimilar(names, name) {
	// Names from Fluent itself have a size and a style: "ic_fluent_rocket_24_filled".
	const plain = name
		.replace(/([a-z])([A-Z])/g, "$1-$2")
		.toLowerCase()
		.replace(/[_\s]+/g, "-")
		.replace(/^(ic-)?(fluent[-:])?/, "")
		.replace(/(-\d+)?-filled$|-\d+$/, "")
		.replace(/-\d+-regular$/, "-regular");
	if (names.includes(plain)) return [plain];
	const other = Object.entries(otherNames).find(([key]) => key === plain)?.[1];
	if (other) return [other];
	const isOutline = plain.endsWith("-regular");
	const words = plain.split("-");
	return names
		.filter((other) => other.endsWith("-regular") === isOutline)
		.map((other) => {
			const typos = distance(plain, other);
			const shares = other.split("-").some((word) => words.includes(word));
			return { other, typos, isClose: typos <= plain.length / 3, shares };
		})
		.filter(({ isClose, shares }) => isClose || shares)
		.sort((a, b) => Number(b.isClose) - Number(a.isClose) || a.typos - b.typos)
		.slice(0, 4)
		.map(({ other }) => other);
}

/**
 * How many letters to add, remove, replace or swap to get from `a` to `b`.
 *
 * @param {string} a
 * @param {string} b
 */
function distance(a, b) {
	const rows = [Array.from({ length: b.length + 1 }, (_, at) => at)];
	for (let i = 1; i <= a.length; i++) {
		rows[i] = [i];
		for (let j = 1; j <= b.length; j++) {
			rows[i][j] = Math.min(
				rows[i - 1][j] + 1,
				rows[i][j - 1] + 1,
				rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
				i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
					? rows[i - 2][j - 2] + 1
					: Number.POSITIVE_INFINITY,
			);
		}
	}
	return rows[a.length][b.length];
}
