import { slug } from "github-slugger";
import { transform } from "lightningcss";
import { bundledThemes } from "shiki/themes";
import { palettes } from "./palettes.js";

/** @typedef {import("./types.ts").Scheme} Scheme */
/** @typedef {import("./types.ts").ThemeColors} ThemeColors */
/** @typedef {[red: number, green: number, blue: number]} Rgb */

/**
 * The look of a website that sets no colors.
 *
 * @type {Record<Scheme, Required<ThemeColors>>}
 */
const defaults = {
	light: {
		accent: "#0f7a55",
		background: "#fcfcfc",
		surface: "#ffffff",
		text: "#0b0b0b",
		muted: "#666666",
		border: "rgb(0 0 0 / 0.1)",
		red: "#c4314b",
		orange: "#b4540a",
		yellow: "#8f6400",
		green: "#0f7a55",
		blue: "#2563c9",
		purple: "#7048c6",
		code: "github-light",
	},
	dark: {
		accent: "#5fd9ae",
		background: "#070707",
		surface: "#0f0f0f",
		text: "#f5f5f5",
		muted: "#969696",
		border: "rgb(255 255 255 / 0.1)",
		red: "#f0808f",
		orange: "#f0a875",
		yellow: "#e5c76b",
		green: "#5fd9ae",
		blue: "#7fb2f5",
		purple: "#b79df2",
		code: "vesper",
	},
};

/** Colors that tell things apart, such as kinds of notes and icons. */
const hues = /** @type {const} */ ([
	"red",
	"orange",
	"yellow",
	"green",
	"blue",
	"purple",
]);

/** What to compare, because one is text on top of the other. */
const readable = /** @type {const} */ ([
	["text", "background"],
	["text", "surface"],
	["muted", "background"],
	["muted", "surface"],
	["accent", "background"],
	["accent", "inline code"],
]);

const modes = ["toggle", "menu", "toggle-menu"];

/**
 * Fills in the theme settings of a config. Every mode ends up with a list of
 * themes that have a light side, a dark side or both.
 *
 * @param {import("./types.ts").ThemeSettings} [settings]
 */
export function resolveTheme(settings = {}) {
	const { mode = "toggle", accent } = settings;
	if (!modes.includes(mode)) {
		throw new Error(
			`There is no theme mode "${mode}". Use one of: ${modes.join(", ")}.`,
		);
	}
	if (accent !== undefined && !isHue(accent) && !parse(accent)) {
		throw new Error(
			`The accent "${accent}" isn't a color. Use one of: ${hues.join(", ")}. Or any CSS color.`,
		);
	}
	const { themes, start } =
		mode === "toggle"
			? readToggle(/** @type {import("./types.ts").ThemeToggle} */ (settings))
			: readList(/** @type {import("./types.ts").ThemeList} */ (settings));

	/**
	 * Colors that are hard to read, in words.
	 *
	 * @type {string[]}
	 */
	const warnings = [];
	const looks = themes.flatMap(({ sides }) =>
		sides.map(({ id, name, scheme, colors, isIncluded }) => {
			// An accent that people set for one of their own themes wins over the general one.
			const own =
				accent && (isIncluded || !colors.accent)
					? { ...colors, accent }
					: colors;
			const { problems, ...look } = describe(name, scheme, own);
			warnings.push(...problems);
			return { id, name, ...look };
		}),
	);
	const repeated = looks.find(
		({ id }, index) => looks.findIndex((look) => look.id === id) !== index,
	);
	if (repeated) {
		throw new Error(`The theme "${repeated.name}" is in the list twice.`);
	}

	return {
		theme: {
			mode,
			start,
			themes: themes.map(({ id, name, sides }) => ({
				id,
				name,
				light: sides.find(({ scheme }) => scheme === "light")?.id,
				dark: sides.find(({ scheme }) => scheme === "dark")?.id,
			})),
		},
		/** The colors of code that the themes need, by the name of their variable. */
		codeThemes:
			/** @type {import("./types.ts").ResolvedConfig["codeThemes"]} */ (
				Object.fromEntries(looks.map(({ code }) => [code, code]))
			),
		/** The colors of the theme that people see first, for pictures. */
		pictureColors: pictureOf(
			themes.find(({ id }) => id === start) ?? themes[0],
			looks,
		),
		css: looks
			.map(({ id, code, variables }) =>
				[
					`[data-palette="${id}"] { ${variables} }`,
					`[data-palette="${id}"] :is(.astro-code, .astro-code span) { color: var(--shiki-${code}); }`,
				].join("\n"),
			)
			.join("\n"),
		warnings,
	};
}

/**
 * The colors for pictures. Dark stands out between other messages, so it is
 * used where a theme has both sides.
 *
 * @template Colors
 * @param {{ sides: { id: string, scheme: Scheme }[] }} theme
 * @param {{ id: string, picture: Colors }[]} looks
 */
function pictureOf({ sides }, looks) {
	const side = sides.find(({ scheme }) => scheme === "dark") ?? sides[0];
	return (looks.find(({ id }) => id === side.id) ?? looks[0]).picture;
}

/** @param {import("./types.ts").ThemeToggle} settings */
function readToggle({ light = "celestial", dark = "celestial" }) {
	const sides = /** @type {const} */ ([
		["light", light],
		["dark", dark],
	]).map(([scheme, entry]) => {
		if (typeof entry !== "string") {
			const name = scheme === "light" ? "Light" : "Dark";
			return { id: scheme, name, scheme, colors: entry, isIncluded: false };
		}
		const side = find(entry).sides.find((side) => side.scheme === scheme);
		if (!side) {
			throw new Error(
				`The theme "${entry}" has no ${scheme} side, so it can't be the ${scheme} one.`,
			);
		}
		return side;
	});
	return { themes: [{ id: "toggle", name: "", sides }], start: "toggle" };
}

/** @param {import("./types.ts").ThemeList} settings */
function readList({ mode, themes: entries = [], default: first }) {
	const themes = entries
		.map((entry) => (typeof entry === "string" ? find(entry) : read(entry)))
		// The plain menu has an entry for each side.
		.flatMap((theme) =>
			mode === "menu"
				? theme.sides.map((side) => ({ ...side, sides: [side], of: theme.id }))
				: { ...theme, of: theme.id },
		);
	if (themes.length === 0) {
		throw new Error(`The theme mode "${mode}" needs a list of "themes".`);
	}
	if (first === undefined) return { themes, start: themes[0].id };

	const wanted = slug(first);
	const start =
		themes.find(({ id }) => id === wanted) ??
		themes.find(({ of }) => of === wanted);
	if (!start) {
		throw new Error(
			`The default theme "${first}" isn't in the list of themes.`,
		);
	}
	return { themes, start: start.id };
}

/**
 * Finds an included theme, or one side of it.
 *
 * @param {string} name
 */
function find(name) {
	const all = Object.values(palettes).map((theme) => read(theme, true));
	const theme = all.find(({ id }) => id === name);
	if (theme) return theme;
	const side = all.flatMap(({ sides }) => sides).find(({ id }) => id === name);
	if (side) return { id: side.id, name: side.name, sides: [side] };
	throw new Error(
		`There is no theme "${name}". Use one of: ${Object.keys(palettes).join(", ")}. Or set your own colors.`,
	);
}

/**
 * @param {import("./types.ts").Theme} theme
 * @param {boolean} [isIncluded]
 */
function read(theme, isIncluded = false) {
	if (!theme.name) throw new Error("Every theme in the list needs a name.");
	const schemes = /** @type {const} */ (["light", "dark"]).filter(
		(scheme) => theme[scheme],
	);
	if (schemes.length === 0) {
		throw new Error(
			`The theme "${theme.name}" needs colors for "light", "dark" or both.`,
		);
	}
	const sides = schemes.map((scheme) => {
		const { name: own, ...colors } = theme[scheme] ?? {};
		const suffix = scheme === "light" ? "Light" : "Dark";
		const name =
			own ?? (schemes.length > 1 ? `${theme.name} ${suffix}` : theme.name);
		return { id: slug(name), name, scheme, colors, isIncluded };
	});
	return { id: slug(theme.name), name: theme.name, sides };
}

/**
 * The variables for one side of a theme. The design uses more shades than
 * people set, and mixes the others from those.
 *
 * @param {string} name
 * @param {Scheme} scheme
 * @param {ThemeColors} own
 */
function describe(name, scheme, own) {
	const unknown = Object.keys(own).find((key) => !(key in defaults[scheme]));
	if (unknown) {
		throw new Error(
			`The theme "${name}" has an unknown color "${unknown}". Use: ${Object.keys(defaults[scheme]).join(", ")}.`,
		);
	}
	if (own.code !== undefined && !Object.hasOwn(bundledThemes, own.code)) {
		const [start] = String(own.code).toLowerCase().split(/[-_ ]/);
		const similar = Object.keys(bundledThemes).filter((id) =>
			id.startsWith(start),
		);
		throw new Error(
			`The theme "${name}" has "${own.code}" as its code colors, but Shiki has no theme with that name. ${similar.length > 0 ? `Did you mean ${similar.join(", ")}? ` : ""}See https://shiki.style/themes for all of them.`,
		);
	}
	const isDark = scheme === "dark";
	const base = { ...defaults[scheme], ...own };
	// The name of a color, such as "purple", means the one of this theme.
	const accentHue = isHue(base.accent) ? base.accent : undefined;
	if (accentHue) base.accent = base[accentHue];
	const { code, ...colors } = base;
	const parsed = /** @type {Record<keyof typeof colors, Rgb>} */ (
		Object.fromEntries(
			Object.entries(colors).map(([key, value]) => {
				const rgb = parse(value);
				if (!rgb) {
					throw new Error(
						`The theme "${name}" has "${value}" as its ${key} color, which isn't a color.`,
					);
				}
				return [key, rgb];
			}),
		)
	);
	const { text } = parsed;
	const { background } = parsed;

	if (own.background || own.text) {
		if (!own.surface) {
			parsed.surface = isDark
				? mix(background, text, 0.035)
				: mix(background, [255, 255, 255], 0.6);
			colors.surface = toCss(parsed.surface);
		}
		if (!own.muted) {
			parsed.muted = mix(background, text, isDark ? 0.62 : 0.65);
			colors.muted = toCss(parsed.muted);
		}
		if (!own.border) colors.border = toCss(text, 0.1);
	}

	// These are also the color of text, so make them darker or lighter where needed.
	/** @param {keyof typeof parsed} key @param {Rgb[]} backs */
	const adjust = (key, ...backs) => {
		const original = parsed[key];
		for (let share = 0; share <= 1; share += 0.05) {
			parsed[key] = mix(original, isDark ? [255, 255, 255] : [0, 0, 0], share);
			if (isReadable(parsed[key], ...backs)) break;
		}
		if (parsed[key].join() !== original.join()) {
			colors[key] = toCss(parsed[key]);
		}
	};
	for (const hue of hues) adjust(hue, background, parsed.surface);

	const sunken = mix(background, text, isDark ? 0.067 : 0.037);
	if (accentHue) adjust("accent", background, parsed.surface, sunken);

	const variables = {
		"--canvas": colors.background,
		"--raised": colors.surface,
		"--sunken": toCss(sunken),
		"--ink": colors.text,
		"--ink-soft": toCss(mix(background, text, isDark ? 0.84 : 0.834)),
		"--ink-muted": colors.muted,
		"--rule": colors.border,
		"--rule-strong": toCss(text, isDark ? 0.32 : 0.3),
		"--tint": toCss(text, isDark ? 0.035 : 0.03),
		"--hover": toCss(text, isDark ? 0.07 : 0.05),
		"--code": toCss(mix(background, text, isDark ? 0.03 : 0.021)),
		"--accent": colors.accent,
		// The usual look has a black or white main button.
		"--primary": own.accent ? colors.accent : colors.text,
		...Object.fromEntries(hues.map((hue) => [`--${hue}`, colors[hue]])),
	};

	const shown = { ...parsed, "inline code": sunken };
	const problems = readable.flatMap(([front, back]) => {
		const ratio = contrast(shown[front], shown[back]);
		return ratio < 4.5
			? `Theme "${name}": "${front}" is hard to read on "${back}". The contrast is ${ratio.toFixed(1)}, and 4.5 or more is easy to read.`
			: [];
	});

	return {
		code,
		problems,
		picture: {
			background: toHex(parsed.background),
			text: toHex(parsed.text),
			muted: toHex(parsed.muted),
			accent: toHex(parsed.accent),
		},
		variables: Object.entries(variables)
			.map(([key, value]) => `${key}: ${value};`)
			.join(" "),
	};
}

/** @param {string} color @returns {color is typeof hues[number]} */
const isHue = (color) => hues.some((hue) => hue === color);

/**
 * Reads any CSS color, without its transparency.
 *
 * @param {string} color
 * @returns {Rgb | undefined}
 */
function parse(color) {
	try {
		// With this transparency, the result always has eight digits.
		const css = transform({
			filename: "color.css",
			minify: true,
			code: Buffer.from(`a{color:rgb(from ${color} r g b/.501)}`),
		}).code.toString();
		const digits = css.match(/^a\{color:#([\da-f]{6})80\}$/)?.[1];
		if (!digits) return;
		const value = Number.parseInt(digits, 16);
		return [value >> 16, (value >> 8) & 255, value & 255];
	} catch {
		return;
	}
}

/**
 * @param {Rgb} from
 * @param {Rgb} to
 * @param {number} share How much of `to` there is, from 0 to 1.
 * @returns {Rgb}
 */
const mix = (from, to, share) => [
	Math.round(from[0] + (to[0] - from[0]) * share),
	Math.round(from[1] + (to[1] - from[1]) * share),
	Math.round(from[2] + (to[2] - from[2]) * share),
];

/** @param {Rgb} color @param {number} [alpha] */
const toCss = (color, alpha) =>
	`rgb(${color.join(" ")}${alpha === undefined ? "" : ` / ${alpha}`})`;

/** @param {Rgb} color */
const toHex = (color) =>
	`#${color.map((part) => part.toString(16).padStart(2, "0")).join("")}`;

/** How different two colors are, from 1 to 21, as WCAG defines it. @param {Rgb} a @param {Rgb} b */
function contrast(a, b) {
	const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
	return (high + 0.05) / (low + 0.05);
}

/** @param {Rgb} color @param {Rgb[]} backs */
const isReadable = (color, ...backs) =>
	backs.every((back) => contrast(color, back) >= 4.5);

/** @param {Rgb} color */
function luminance(color) {
	const [red, green, blue] = color.map((part) => {
		const share = part / 255;
		return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
