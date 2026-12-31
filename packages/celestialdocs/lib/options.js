import { distance } from "./distance.js";

/**
 * The options that an object in the config can have. A name stands for a value
 * that isn't checked here, and an object for one that has options of its own.
 *
 * @typedef {{ [name: string]: true | Options | ((value: object) => Options) }} Options
 */

/** @type {Options} */
const link = { label: true, href: true };

/** @type {Options} */
const menuLink = { ...link, icon: true, detail: true };

/** @type {Options} */
const group = { label: true, pages: true };

/** @type {Options} */
const folderGroup = { label: true, folder: true, first: true };

/** @type {Options} */
const toggle = { mode: true, accent: true, light: true, dark: true };

/** @type {Options} */
const list = {
	mode: true,
	accent: true,
	themes: { name: true, light: true, dark: true },
	default: true,
};

/** @type {Options} */
const section = {
	label: true,
	icon: true,
	hint: true,
	folder: true,
	groups: (item) => ("folder" in item ? folderGroup : group),
};

/**
 * Every option, except for the colors of a theme, which `themes.js` checks. A
 * test compares this with the types.
 *
 * @type {Options}
 */
export const options = {
	name: true,
	description: true,
	site: true,
	language: true,
	image: true,
	redirects: true,
	ai: { training: true, answers: true },
	logo: true,
	github: true,
	stars: true,
	editBase: true,
	contentDir: true,
	theme: (theme) =>
		"mode" in theme && theme.mode !== "toggle" ? list : toggle,
	nav: menuLink,
	menu: { title: true, links: menuLink },
	docs: section,
	versions: {
		label: true,
		status: true,
		branch: true,
		folder: true,
		released: true,
		hidden: true,
		docs: section,
	},
	changelog: true,
	footer: { title: true, links: link },
};

/** Options that exist, but not with every `mode` of the theme. */
const modes = {
	themes: '"menu" or "toggle-menu"',
	default: '"menu" or "toggle-menu"',
	light: '"toggle"',
	dark: '"toggle"',
};

/**
 * Finds options that don't exist, such as misspelled ones. They would do
 * nothing, so people should hear about them.
 *
 * @param {object} config
 */
export function checkOptions(config) {
	/** @type {string[]} */
	const problems = [];

	/**
	 * @param {unknown} value
	 * @param {Options} known
	 * @param {string} place Where the value is, such as `docs[0]`.
	 */
	const check = (value, known, place) => {
		if (typeof value !== "object" || value === null) return;
		for (const [name, child] of Object.entries(value)) {
			if (child === undefined) continue;
			const at = [place, name].filter(Boolean).join(".");
			if (!Object.hasOwn(known, name)) {
				problems.push(describe(name, at, place, Object.keys(known)));
				continue;
			}
			const inner = known[name];
			if (inner === true) continue;
			const isList = Array.isArray(child);
			for (const [index, item] of (isList ? child : [child]).entries()) {
				if (typeof item !== "object" || item === null) continue;
				check(
					item,
					typeof inner === "function" ? inner(item) : inner,
					isList ? `${at}[${index}]` : at,
				);
			}
		}
	};
	check(config, options, "");
	return problems;
}

/**
 * @param {string} name
 * @param {string} at
 * @param {string} place
 * @param {string[]} known
 */
function describe(name, at, place, known) {
	if (place === "theme" && Object.hasOwn(modes, name)) {
		const mode = modes[/** @type {keyof typeof modes} */ (name)];
		return `"${at}" in the config does nothing, because it only works with the "mode" ${mode}.`;
	}
	const [closest] = known
		.map((other) => ({
			other,
			typos: distance(name.toLowerCase(), other.toLowerCase()),
		}))
		.filter(({ typos }) => typos <= Math.max(1, name.length / 3))
		.sort((a, b) => a.typos - b.typos);
	const help = closest
		? `Did you mean "${closest.other}"?`
		: `You can use: ${known.join(", ")}.`;
	return `"${at}" in the config does nothing, because there is no option with that name. ${help}`;
}
