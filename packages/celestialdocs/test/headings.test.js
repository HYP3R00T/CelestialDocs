import assert from "node:assert/strict";
import { test } from "node:test";
import { setLevel, withoutArrivals } from "../src/lib/headings.ts";

const title =
	'<h2 data-title="true" class="block-title print"><span>A</span></h2>';

test("a title gets the level of its place", () => {
	assert.equal(
		setLevel(title, 3),
		'<h3 class="block-title print"><span>A</span></h3>',
	);
	assert.equal(setLevel(title + title, 3).match(/<h3/g)?.length, 2);
	// Only one main title.
	assert.match(setLevel(title + title, 1), /^<h1.*<\/h1><h2.*<\/h2>$/);
	const own = '<h2 class="block-title print">A</h2>';
	assert.equal(setLevel(own, 1), own);
	assert.equal(setLevel(undefined, 3), "");
});

test("titles in a block that arrives as a whole don't arrive on their own", () => {
	assert.equal(
		withoutArrivals('<p class="block-text rise mine">rise</p>'),
		'<p class="block-text mine">rise</p>',
	);
	assert.equal(
		withoutArrivals('<p class="mine rise">A</p>'),
		'<p class="mine rise">A</p>',
	);
});
