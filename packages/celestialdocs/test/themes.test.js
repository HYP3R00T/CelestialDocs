import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bundledThemes } from "shiki/themes";
import { palettes } from "../src/integration/palettes.js";
import { resolveTheme } from "../src/integration/themes.js";

const included =
	/** @type {import("../src/integration/types.ts").IncludedTheme[]} */ (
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

test("one accent can apply to every theme", () => {
	const { css, warnings } = resolveTheme({
		mode: "menu",
		accent: "purple",
		themes: [
			"celestial",
			"dracula",
			{ name: "Harbor", dark: { accent: "#79c0ff" } },
			{ name: "Dune", dark: { purple: "#d0a0ff" } },
		],
	});
	const accents = [...css.matchAll(/--accent: ([^;]+);/g)].map(([, it]) => it);
	assert.deepEqual(accents, [
		"#7048c6",
		"#b79df2",
		"#bd93f9",
		"#79c0ff",
		"#d0a0ff",
	]);
	assert.deepEqual(warnings, []);
});

test("every color works as the accent of the included themes", () => {
	for (const accent of ["red", "orange", "yellow", "green", "blue", "purple"]) {
		const { warnings } = resolveTheme({
			mode: "menu",
			accent,
			themes: included,
		});
		assert.deepEqual(warnings, []);
	}
});

test("an accent that is hard to read gives a warning", () => {
	const { warnings } = resolveTheme({ accent: "#0550ae" });
	assert.equal(warnings.length, 2);
	assert.match(warnings[0], /"Celestial Dark": "accent" is hard to read/);
	assert.match(warnings[1], /on "inline code"/);
});

test("each side can name a Shiki theme for its code", () => {
	const { codeThemes, css } = resolveTheme({ dark: { code: "night-owl" } });
	assert.deepEqual(Object.keys(codeThemes), ["github-light", "night-owl"]);
	assert.match(css, /"dark"\] :is\(.*--shiki-night-owl/);
});

test("the editor suggests every Shiki theme", () => {
	const types = readFileSync(
		new URL("../src/integration/types.ts", import.meta.url),
		"utf8",
	);
	const [, list] = types.match(/type CodeTheme =([^;]+);/) ?? [];
	const names = [...(list ?? "").matchAll(/"([^"]+)"/g)].map(
		([, name]) => name,
	);
	assert.deepEqual(names.sort(), Object.keys(bundledThemes).sort());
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
		[{ accent: "nope" }, /accent "nope" isn't a color. Use one of: red/],
		[{ light: { link: "red" } }, /unknown color "link"/],
		[{ dark: { code: "github-drak" } }, /Did you mean github-dark/],
		[{ dark: { code: "nope" } }, /no theme with that name. See/],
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
