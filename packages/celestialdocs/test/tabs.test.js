import assert from "node:assert/strict";
import { test } from "node:test";
import { readTabs } from "../src/lib/tabs.ts";

/** @param {string} label @param {string} content */
const tab = (label, content, icon = "") =>
	`<div data-tab="${label}"${icon && ` data-icon="${icon}"`}><p>${label}</p>${content}</div>`;

test("each tab becomes a panel, and the first one is open", () => {
	const { tabs, panels } = readTabs(
		tab("npm", "One", "box") + tab("R&#38;D &#34;x&#34;", "Two"),
		"tabs-1",
	);
	assert.deepEqual(tabs, [
		{ label: "npm", icon: "box", id: "tabs-1-1" },
		{ label: 'R&D "x"', icon: undefined, id: "tabs-1-2" },
	]);
	const open = panels.match(/<div role="tabpanel"[^>]*>/g);
	assert.deepEqual(open, [
		'<div role="tabpanel" id="tabs-1-1-panel" aria-labelledby="tabs-1-1" tabindex="0">',
		'<div role="tabpanel" id="tabs-1-2-panel" aria-labelledby="tabs-1-2" tabindex="0" hidden="until-found">',
	]);
});

test("the keyboard stops at a panel only when nothing in it takes focus", () => {
	const { panels } = readTabs(
		tab("A", "Text") + tab("B", '<a href="/">Link</a>'),
		"t",
	);
	assert.equal(panels.match(/tabindex="0"/g)?.length, 1);
	assert.match(panels, /id="t-1-panel"[^>]*tabindex="0"/);
});

test("tabs inside a tab stay with their own group", () => {
	const inner = readTabs(tab("X", "x") + tab("Y", "y"), "in");
	const outer = readTabs(tab("A", inner.panels) + tab("B", "b"), "out");
	assert.deepEqual(
		outer.tabs.map(({ label }) => label),
		["A", "B"],
	);
	assert.match(outer.panels, /id="in-2-panel"/);
});
