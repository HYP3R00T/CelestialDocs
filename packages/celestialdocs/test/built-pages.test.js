import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { describePage, finishPages } from "../src/integration/built-pages.js";

const look = /** @type {any} */ ({});

/**
 * @param {import("node:test").TestContext} t
 * @param {Record<string, string>} files
 * @param {string} [base]
 */
async function finish(t, files, base = "") {
	const folder = mkdtempSync(path.join(tmpdir(), "celestialdocs-"));
	t.after(() => rmSync(folder, { recursive: true, force: true }));
	for (const [name, text] of Object.entries(files)) {
		const file = path.join(folder, name);
		mkdirSync(path.dirname(file), { recursive: true });
		writeFileSync(file, text);
	}
	/** @type {string[]} */
	const warnings = [];
	await finishPages({
		folder,
		base,
		origin: "https://example.com",
		look,
		warn: (message) => warnings.push(message),
	});
	const read = (/** @type {string} */ name) =>
		readFileSync(path.join(folder, name), "utf8");
	return { warnings, read };
}

test("a page describes itself", () => {
	const page = describePage(
		'<meta property="og:title" content="A &amp; B"><meta name="robots" content="noindex"><link rel="canonical" href="https://example.com/a/">',
	);
	assert.equal(page.title, "A & B");
	assert.equal(page.isHidden, true);
	assert.equal(page.canonical, "https://example.com/a/");
	assert.equal(page.image, undefined);
});

test("links lead straight to the address of the page", async (t) => {
	const { read, warnings } = await finish(
		t,
		{
			"index.html":
				'<a href="/base/docs">1</a><a href="/base/docs#a">2</a><a href="/base/docs?q=1#a">3</a><a href="/base/a.md">4</a><a href="https://x.com/docs">5</a>',
			"docs/index.html": "",
			"a.md": "",
		},
		"/base",
	);
	assert.equal(
		read("index.html"),
		'<a href="/base/docs/">1</a><a href="/base/docs/#a">2</a><a href="/base/docs/?q=1#a">3</a><a href="/base/a.md">4</a><a href="https://x.com/docs">5</a>',
	);
	assert.deepEqual(warnings, []);
});

test("broken links and missing pictures are named, except in hidden pages", async (t) => {
	const { warnings } = await finish(t, {
		"index.html":
			'<meta property="og:image" content="https://example.com/no.png"><a href="/gone">1</a>',
		"old/index.html":
			'<meta name="robots" content="noindex"><a href="/lost">1</a>',
	});
	assert.equal(warnings.length, 2);
	assert.match(warnings[0], /"\/no\.png" of the page "\/"/);
	assert.match(warnings[1], /\/gone, in \//);
	assert.doesNotMatch(warnings[1], /lost/);
});
