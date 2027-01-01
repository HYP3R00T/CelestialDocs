import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveRedirects } from "../src/integration/redirects.js";

const pages = new Set([
	"/docs",
	"/docs/a",
	"/docs/v1",
	"/docs/v1/a",
	"/docs/v1/b/c",
]);
const resolve = (/** @type {Record<string, string>} */ redirects) =>
	Object.fromEntries(resolveRedirects(redirects, pages));

test("an old address leads to the new one", () => {
	assert.deepEqual(
		resolve({ "/old/": "/docs/a#top", "/shop": "https://example.com" }),
		{ "/old": "/docs/a#top", "/shop": "https://example.com" },
	);
});

test("a folder becomes one entry for each of its pages", () => {
	assert.deepEqual(resolve({ "/guide/*": "/docs/v1/*" }), {
		"/guide": "/docs/v1",
		"/guide/a": "/docs/v1/a",
		"/guide/b/c": "/docs/v1/b/c",
	});
});

test("pages that exist stay, and the more exact entry wins", () => {
	assert.deepEqual(
		resolve({ "/docs/*": "/docs/v1/*", "/docs/b/c": "/docs/a" }),
		{ "/docs/b/c": "/docs/a" },
	);
});

test("mistakes say what to write", () => {
	assert.throws(() => resolve({ old: "/docs" }), /"old".*"\/docs\/install"/);
	assert.throws(() => resolve({ "/old": "docs" }), /starts with "\/"/);
	assert.throws(() => resolve({ "/docs/a": "/docs" }), /there is a page/);
	assert.throws(() => resolve({ "/x/*": "/docs/v9/*" }), /no pages/);
	assert.throws(() => resolve({ "/x/*": "/docs/a" }), /another folder/);
});
