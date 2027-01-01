import assert from "node:assert/strict";
import { test } from "node:test";
import { findPreviews, previews } from "../src/integration/previews.js";

test("only blocks marked preview are found, with their place and heading", () => {
	const found = findPreviews(
		[
			"## One",
			"```astro preview small height=300 {1}",
			"<A />",
			"```",
			"```astro",
			"## not a heading",
			"```",
			"````md",
			"```astro preview",
			"<B />",
			"```",
			"````",
			"## Two",
			'  ````astro title="Mine" preview',
			"  <C />",
			"  ```",
			"  ````",
		].join("\n"),
	);
	assert.deepEqual(found, [
		{
			language: "astro",
			code: "<A />",
			line: 2,
			length: 3,
			title: "One",
			height: 300,
			small: true,
			meta: "preview small height=300 {1}",
		},
		{
			language: "astro",
			code: "<C />\n```",
			line: 14,
			length: 4,
			title: "Mine",
			height: undefined,
			small: false,
			meta: 'title="Mine" preview',
		},
	]);
});

/** @param {string} id @param {string} code */
const transform = (id, code) => {
	const [plugin] = previews({
		contentDir: "/site/content",
		versionsDir: "/site/versions",
		pagesDir: "/site/pages",
		homes: ["/site/index.astro"],
	});
	const run =
		/** @type {(code: string, id: string) => { code: string } | undefined} */ (
			/** @type {unknown} */ (plugin.transform)
		);
	return run(code, id)?.code;
};

test("a Markdown example becomes a file of its own, on the same lines", () => {
	const page = [
		"# Page",
		"````mdx preview {2}",
		"```ts",
		"a",
		"```",
		"````",
		"The end.",
	];
	const lines =
		transform("/site/content/a.mdx", page.join("\n"))?.split("\n") ?? [];
	assert.match(
		lines[1],
		/^<CodePreview \{\.\.\..*"language":"mdx".*\}><CelestialExample1 components=\{props\.components\} \/><\/CodePreview>$/,
	);
	assert.equal(lines[6], "The end.");
	assert.equal(
		lines.at(-1),
		'import CelestialExample1 from "/site/content/a.mdx.preview1.mdx";',
	);
});

test("a preview inside another one is a mistake", () => {
	assert.throws(
		() =>
			transform(
				"/site/content/a.mdx.preview1.mdx",
				"```astro preview\n<A />\n```",
			),
		/can't have another one inside/,
	);
});
