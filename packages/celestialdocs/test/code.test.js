import assert from "node:assert/strict";
import { test } from "node:test";
import { codeToHtml } from "shiki";
import {
	marks,
	numbers,
	readMeta,
	transformers,
} from "../src/integration/code.js";

test("the first line of a code block names lines and words", () => {
	const read = (/** @type {string} */ meta) => {
		const { lines, words } = readMeta(meta);
		return [[...lines], words];
	};
	assert.deepEqual(read('title="a.ts" {2,4-6}'), [[2, 4, 5, 6], []]);
	assert.deepEqual(read("{ 1, 3 } /name/ /docs\\/index.mdx/"), [
		[1, 3],
		["name", "docs/index.mdx"],
	]);
	// A file name is not an instruction, and neither is a path.
	assert.deepEqual(read('title="src/{2}/a b/c.ts" src/lib/a.ts'), [[], []]);
	// Text to highlight can look like one, though.
	assert.deepEqual(read('/title="a.ts"/ /{3}/'), [[], ['title="a.ts"', "{3}"]]);
	assert.deepEqual(read(""), [[], []]);
});

/** @param {string} html */
const toText = (html) =>
	html
		.replace(/<[^>]+>/g, "")
		.replaceAll("&#x3C;", "<")
		.replaceAll("&#x26;", "&");

test("marked code keeps its text", async () => {
	const code =
		'const name = "Stargazer";\nconst site = name + "<b>";\nshow(names);';
	const html = await codeToHtml(code, {
		lang: "ts",
		theme: "github-light",
		meta: { __raw: "{2} /name/ /names/" },
		transformers: [marks],
	});
	const lines = html.match(/<span class="line[^"]*"/g);
	assert.deepEqual(lines, [
		'<span class="line"',
		'<span class="line is-marked"',
		'<span class="line"',
	]);
	const words = [...html.matchAll(/<mark[^>]*>(.*?)<\/mark>/g)];
	assert.deepEqual(
		words.map(([, word]) => toText(word)),
		["name", "name", "names"],
	);
	assert.equal(toText(html), code);
});

test("a block with a title and marks still gets its name and buttons", async () => {
	const html = await codeToHtml("a\nb\n", {
		lang: "sh",
		theme: "github-light",
		meta: { __raw: 'title="setup.sh" {1}' },
		transformers,
	});
	assert.match(html, /<figcaption>.*setup\.sh.*data-copy-code/);
	assert.match(html, /class="line is-marked"/);
});

test("line numbers start at 1, or where the block says", () => {
	const start = (/** @type {string} */ meta) => readMeta(meta).start;
	assert.equal(start("numbers"), 1);
	assert.equal(start('title="a.ts" numbers=42 {44}'), 42);
	assert.equal(start('numbers="42"'), 42);
	assert.equal(start("numbers=0"), 0);
	// Only the word by itself counts.
	assert.equal(start('title="numbers=x" /numbers/ {1} linenumbers'), undefined);
	for (const wrong of ["abc", "", "-1", "1.5", "{42}"])
		assert.throws(() => start(`numbers=${wrong}`), /such as "numbers=42"/);
});

test("numbers are beside the code, and lines are named by them", async () => {
	const code = "a\n\nb\nc\nd";
	const html = await codeToHtml(code, {
		lang: "text",
		theme: "github-light",
		meta: { __raw: "numbers=998 {1000}" },
		transformers: [marks, numbers],
	});
	assert.deepEqual(
		[...html.matchAll(/data-number="(\d+)"/g)].map(([, number]) => number),
		["998", "999", "1000", "1001", "1002"],
	);
	assert.match(html, /class="line is-marked" data-number="1000"/);
	assert.match(html, /<pre class="[^"]*numbered"[^>]*--digits:4/);
	assert.equal(toText(html), code);
});

test("a number takes the place of the prompt", async () => {
	const render = (/** @type {string} */ meta) =>
		codeToHtml("npm test", {
			lang: "sh",
			theme: "github-light",
			meta: { __raw: meta },
			transformers,
		});
	assert.match(await render(""), /data-prompt/);
	assert.doesNotMatch(await render("numbers"), /data-prompt/);
});
