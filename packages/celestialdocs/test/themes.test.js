import assert from "node:assert/strict";
import { test } from "node:test";
import { palettes } from "../lib/palettes.js";
import { resolveTheme } from "../lib/themes.js";

const included = /** @type {import("../lib/types.ts").IncludedTheme[]} */ (
	Object.keys(palettes)
);

test("without settings, there is a toggle with the usual look", () => {
	const { theme, warnings } = resolveTheme();
	assert.deepEqual(theme, {
		mode: "toggle",
		start: "toggle",
		themes: [
			{
				id: "toggle",
				name: "",
				light: "celestial-light",
				dark: "celestial-dark",
			},
		],
	});
	assert.deepEqual(warnings, []);
});

test("the toggle takes any two themes", () => {
	const { theme } = resolveTheme({ light: "catppuccin", dark: "tokyo-night" });
	assert.equal(theme.themes[0].light, "catppuccin-latte");
	assert.equal(theme.themes[0].dark, "tokyo-night");
});

test("a side can set only one color", () => {
	const { css, warnings } = resolveTheme({ light: { accent: "#0550ae" } });
	assert.match(css, /"light"\] \{ --canvas: #fcfcfc;.*--accent: #0550ae;/);
	assert.match(css, /"celestial-dark"\] \{.*--accent: #5fd9ae;/);
	assert.deepEqual(warnings, []);
});

test("the menu has an entry for each side", () => {
	const { theme } = resolveTheme({
		mode: "menu",
		default: "catppuccin-mocha",
		themes: [
			"catppuccin",
			"nord",
			{ name: "Harbor", light: {}, dark: { name: "Harbor at night" } },
		],
	});
	assert.deepEqual(
		theme.themes.map(({ name }) => name),
		[
			"Catppuccin Latte",
			"Catppuccin Mocha",
			"Nord",
			"Harbor Light",
			"Harbor at night",
		],
	);
	assert.equal(theme.start, "catppuccin-mocha");
});

test("the toggle menu keeps the sides together", () => {
	const { theme } = resolveTheme({
		mode: "toggle-menu",
		themes: ["catppuccin", "gruvbox-dark"],
	});
	assert.deepEqual(
		theme.themes.map(({ name, light, dark }) => [name, light, dark]),
		[
			["Catppuccin", "catppuccin-latte", "catppuccin-mocha"],
			["Gruvbox Dark", undefined, "gruvbox-dark"],
		],
	);
});

test("the included themes are easy to read", () => {
	const { warnings } = resolveTheme({ mode: "menu", themes: included });
	assert.deepEqual(warnings, []);
});

test("the other shades follow from the background and the text", () => {
	const { css, warnings } = resolveTheme({
		dark: { background: "navy", text: "oklch(97% 0.02 200)" },
	});
	assert.doesNotMatch(css, /#0f0f0f|#969696/);
	assert.deepEqual(warnings, []);
});

test("the extra colors become readable by themselves", () => {
	const { css, warnings } = resolveTheme({
		light: { yellow: "#ffee00", blue: "#0550ae" },
	});
	assert.doesNotMatch(css, /--yellow: #ffee00/);
	assert.match(css, /--blue: #0550ae/);
	assert.deepEqual(warnings, []);
});

test("colors that are hard to read give a warning", () => {
	const { warnings } = resolveTheme({ light: { muted: "#bbbbbb" } });
	assert.equal(warnings.length, 2);
	assert.match(warnings[0], /"Light": "muted" is hard to read/);
});

test("mistakes stop with a clear message", () => {
	const menu = (/** @type {unknown[]} */ ...themes) => ({
		mode: "menu",
		themes,
	});
	/** @type {[unknown, RegExp][]} */
	const mistakes = [
		[{ mode: "list" }, /no theme mode "list".*toggle-menu/],
		[{ light: "nord" }, /"nord" has no light side/],
		[{ light: "solarized" }, /no theme "solarized".*nord/],
		[{ light: { accent: "nope" } }, /"nope" as its accent/],
		[{ light: { accent: "red;}body{" } }, /isn't a color/],
		[{ light: { link: "red" } }, /unknown color "link"/],
		[{ mode: "toggle-menu" }, /needs a list of "themes"/],
		[menu({ name: "A" }), /needs colors for "light", "dark" or both/],
		[menu({ light: {} }), /needs a name/],
		[menu("gruvbox", "gruvbox-dark"), /"Gruvbox Dark" is in the list twice/],
		[{ ...menu("nord"), default: "dracula" }, /"dracula" isn't in the list/],
	];
	for (const [settings, message] of mistakes) {
		assert.throws(() => resolveTheme(/** @type {any} */ (settings)), message);
	}
});
