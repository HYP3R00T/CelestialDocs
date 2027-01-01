import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkIcons, findIcon, loadIcons } from "../src/integration/icons.js";

const set = createRequire(import.meta.url).resolve(
	"@iconify-json/fluent/icons.json",
);
const own = fileURLToPath(new URL("../src/assets/icons", import.meta.url));
const icons = loadIcons(set, own);

test("the editor knows every icon", () => {
	const types = readFileSync(
		new URL("../src/integration/icon-names.d.ts", import.meta.url),
		"utf8",
	);
	const names = [...types.matchAll(/"([^"]+)"/g)].map(([, name]) => name);
	assert.deepEqual(
		[...names, "github", "screen"].sort(),
		[...icons.keys()].sort(),
	);
});

test("an icon has the drawing that was made for its size", () => {
	assert.equal(findIcon(icons, "rocket", 15).width, 16);
	assert.equal(findIcon(icons, "rocket", 24).width, 24);
	assert.equal(findIcon(icons, "rocket", 90).width, 48);
	assert.notEqual(
		findIcon(icons, "rocket", 16).body,
		findIcon(icons, "rocket-regular", 16).body,
	);
});

test("a wrong name gets the closest ones", () => {
	const message = (/** @type {string} */ name) => {
		try {
			findIcon(icons, name, 16);
		} catch (error) {
			return String(error);
		}
	};
	assert.match(message("rokcet") ?? "", /Did you mean rocket\?/);
	assert.match(message("ic_fluent_rocket_24_filled") ?? "", /mean rocket\?/);
	assert.match(message("githb") ?? "", /mean github\?/);
	assert.match(message("trash") ?? "", /mean delete\?/);
	assert.match(message("zzzz") ?? "", /^Error: Unknown icon "zzzz"\. See/);
	assert.throws(
		() => checkIcons(icons, { docs: [{ icon: "book" }, { icon: "boook" }] }),
		/docs\[1\]\.icon in the config: .*Did you mean book/,
	);
});
