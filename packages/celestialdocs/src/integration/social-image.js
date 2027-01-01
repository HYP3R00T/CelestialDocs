import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { create } from "fontkitten";

/** The size that social networks and chat apps ask for. */
export const size = { width: 1200, height: 630 };

/** Space on the left and right. */
const margin = 80;

/** Each has the letters of some languages. */
const files = [
	"latin",
	"latin-ext",
	"vietnamese",
	"cyrillic",
	"cyrillic-ext",
	"extra",
];

/** @type {import("fontkitten").Font[] | undefined} */
let loaded;

function fonts() {
	loaded ??= files.map((name) => {
		const file = import.meta.resolve(
			`@fontsource-variable/geist/files/geist-${name}-wght-normal.woff2`,
		);
		const font = create(readFileSync(fileURLToPath(file)));
		return /** @type {import("fontkitten").Font} */ (font);
	});
	return loaded;
}

/** @param {string} letter */
function find(letter) {
	const code = letter.codePointAt(0) ?? 0;
	const font = fonts().find((font) => font.hasGlyphForCodePoint(code));
	return font?.glyphForCodePoint(code);
}

/** Emoji are pictures and not letters, so leave them out. */
const clean = (/** @type {string} */ text) =>
	text
		.replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, (character) =>
			find(character) ? character : "",
		)
		.replace(/\s+/g, " ")
		.trim();

/** Whether the font has every letter. @param {string} text */
export const canDraw = (text) =>
	[...clean(text)].every((letter) => find(letter));

/**
 * @typedef {object} Style
 * @property {number} size
 * @property {string} fill
 * @property {number} [tracking] Space between letters, as a share of the size.
 * @property {number} [weight] How much wider the lines get. The font file only
 * draws its regular weight.
 */

/** @param {string} text @param {Style} style */
const widthOf = (text, { size, tracking = 0 }) =>
	[...text].reduce(
		(width, letter) =>
			width + (find(letter)?.advanceWidth ?? 0) + tracking * 1000,
		0,
	) *
	(size / 1000);

/**
 * Text as shapes, so that it looks the same on every computer.
 *
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {Style} style
 */
function draw(text, x, y, style) {
	const { size, fill, tracking = 0, weight = 0 } = style;
	let at = 0;
	const letters = [...text].map((letter) => {
		const glyph = find(letter);
		if (!glyph) return "";
		const shape = `<path transform="translate(${at})" d="${glyph.path.toSVG()}"/>`;
		at += glyph.advanceWidth + tracking * 1000;
		return shape;
	});
	const scale = size / 1000;
	return `<g transform="translate(${x} ${y}) scale(${scale} ${-scale})" fill="${fill}" stroke="${fill}" stroke-width="${weight}">${letters.join("")}</g>`;
}

/**
 * Breaks text into lines, and ends with "…" when it doesn't fit.
 *
 * @param {string} text
 * @param {Style} style
 * @param {number} most How many lines there can be.
 */
function wrap(text, style, most) {
	const room = size.width - 2 * margin;
	/** @type {string[]} */
	const lines = [];
	for (const word of text.split(" ")) {
		const longer = lines.length > 0 ? `${lines.at(-1)} ${word}` : word;
		if (lines.length > 0 && widthOf(longer, style) <= room) {
			lines[lines.length - 1] = longer;
		} else lines.push(word);
	}
	const fits =
		lines.length <= most && lines.every((line) => widthOf(line, style) <= room);
	const shown = lines.slice(0, most).map((line, index) => {
		const isCut = index === most - 1 && lines.length > most;
		if (!isCut && widthOf(line, style) <= room) return line;
		let short = line;
		while (short && widthOf(`${short}…`, style) > room) {
			short = short.slice(0, -1);
		}
		return `${short.replace(/[\s.,:;]+$/, "")}…`;
	});
	return { lines: shown, fits };
}

/**
 * The look that every picture of a website shares.
 *
 * @typedef {object} Look
 * @property {string} name The name of the website.
 * @property {string} [address] Its address, without "https://".
 * @property {string} [logo] The text of an SVG file.
 * @property {{ background: string, text: string, muted: string, accent: string }} colors
 */

/**
 * Draws the preview image of a page as an SVG.
 *
 * @param {{ title: string, description?: string, label?: string }} page
 * @param {Look} look
 */
export function drawSocialImage(page, look) {
	const { background, text, muted, accent } = look.colors;
	const name = canDraw(look.name) ? clean(look.name) : "";
	// Without the letters of the title, the picture is about the whole website.
	const isDrawn = canDraw(page.title);
	const title = isDrawn ? clean(page.title) : name;
	const extra = (/** @type {string | undefined} */ words) =>
		isDrawn && words && canDraw(words) ? clean(words) : "";

	/** @type {Style} */
	const heading = { size: 82, fill: text, tracking: -0.035, weight: 34 };
	let titleLines = wrap(title, heading, 2);
	for (const size of [70, 60]) {
		if (titleLines.fits) break;
		heading.size = size;
		titleLines = wrap(title, heading, size === 60 ? 3 : 2);
	}
	/** @type {Style} */
	const small = { size: 31, fill: muted };
	const description = extra(page.description);
	const about = description ? wrap(description, small, 2).lines : [];
	const label = extra(page.label);

	// From the bottom up, so that the empty space is in the middle.
	/** @type {string[]} */
	const parts = [];
	let y = size.height - 72;
	if (look.address && canDraw(look.address)) {
		parts.push(draw(look.address, margin, y, { size: 25, fill: muted }));
		y -= 62;
	}
	for (const line of [...about].reverse()) {
		parts.push(draw(line, margin, y, small));
		y -= 44;
	}
	if (about.length > 0) y -= 18;
	for (const line of [...titleLines.lines].reverse()) {
		parts.push(draw(line, margin - 4, y, heading));
		y -= heading.size * 1.08;
	}
	if (label) {
		parts.push(
			draw(label, margin, y - 4, { size: 28, fill: accent, weight: 18 }),
		);
	}
	if (look.logo) {
		// The logo is one color on the website too, whatever is in the file.
		parts.push(
			`<filter id="ink"><feFlood flood-color="${text}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`,
			`<image x="${margin}" y="70" width="46" height="46" filter="url(#ink)" href="data:image/svg+xml;base64,${Buffer.from(look.logo).toString("base64")}"/>`,
		);
	}
	parts.push(
		draw(name, look.logo ? margin + 62 : margin, 104, {
			size: 33,
			fill: text,
			tracking: -0.02,
			weight: 28,
		}),
	);

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}">
<rect width="100%" height="100%" fill="${background}"/>
<g fill="none" stroke="${text}" stroke-opacity="0.1"><circle cx="1090" cy="80" r="380"/><circle cx="1090" cy="80" r="520"/></g>
<circle cx="1090" cy="80" r="250" fill="${text}" fill-opacity="0.045"/>
<circle cx="723" cy="180" r="9" fill="${accent}"/>
${parts.join("\n")}
</svg>`;
}
