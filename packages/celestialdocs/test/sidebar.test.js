import assert from "node:assert/strict";
import { test } from "node:test";
import { fillSections } from "../src/lib/sidebar.ts";

/**
 * Pages from file names. The title is the file name, unless `data` has another.
 *
 * @param {Record<string, { title?: string, order?: number, sidebar?: boolean }>} files
 */
const pages = (files) =>
	Object.entries(files).map(([file, data]) => ({
		id: file.toLowerCase().replace(/\/index$/, ""),
		filePath: `docs/content/${file}.mdx`,
		data: { title: file.split("/").at(-1) ?? "", ...data },
	}));

/** @param {string[]} files */
const plain = (...files) =>
	pages(Object.fromEntries(files.map((file) => [file, {}])));

/**
 * The sidebar as text: one list for each section.
 *
 * @param {import("../src/integration/types.ts").DocsSection["groups"] | Partial<import("../src/integration/types.ts").DocsSection>[]} sections
 * @param {ReturnType<typeof pages>} docs
 */
function show(sections, docs, isBorrowed = false) {
	const list = /** @type {any[]} */ (sections ?? [{}]);
	const isGroups = list.some(
		(item) => typeof item === "string" || "pages" in item || !("label" in item),
	);
	const full = (isGroups ? [{ groups: sections }] : list).map((section) => ({
		label: "Docs",
		icon: /** @type {const} */ ("book"),
		...section,
	}));
	const filled = fillSections(full, docs, {
		pathOf: ({ id }) => id,
		place: "content",
		isBorrowed,
	}).map(({ groups }) =>
		groups.map(({ label, pages }) =>
			[label && `${label}:`, ...pages.map(({ id }) => id)]
				.filter(Boolean)
				.join(" "),
		),
	);
	return isGroups ? filled[0] : filled;
}

test("without groups, the folders decide", () => {
	const docs = plain(
		"guides/write",
		"guides/index",
		"zebra",
		"index",
		"about",
		"API/v10",
		"API/v9",
		"getting-started/install",
		"guides/advanced/cache",
		"guides-extra/more",
	);
	assert.deepEqual(show(undefined, docs), [
		"index about zebra",
		"API: api/v9 api/v10",
		"Getting started: getting-started/install",
		"Guides: guides guides/write",
		"Advanced: guides/advanced/cache",
		"Guides extra: guides-extra/more",
	]);
});

test("a folder with only an index page is a single page", () => {
	const docs = plain("index", "deploy/index", "guides/a", "guides/b/index");
	assert.deepEqual(show(undefined, docs), [
		"index deploy",
		"Guides: guides/a guides/b",
	]);
	// A group that the config asks for always shows.
	assert.deepEqual(show([{ folder: "deploy" }], docs), ["Deploy: deploy"]);
});

test("order comes before the titles, and sidebar: false hides", () => {
	const docs = pages({
		index: { order: 9 },
		a: {},
		b: { order: 2 },
		c: { order: 1 },
		d: { title: "0" },
		draft: { sidebar: false },
		"hidden/page": { sidebar: false },
	});
	assert.deepEqual(show(undefined, docs), ["index c b d a"]);
	assert.deepEqual(show(["draft", "a"], docs), ["a"]);
});

test("the config names the exceptions", () => {
	const docs = plain(
		"index",
		"faq",
		"guides/index",
		"guides/a",
		"guides/install",
		"guides/deep/x",
		"other/y",
	);
	assert.deepEqual(
		show(
			[
				"index",
				{ label: "Start building", folder: "guides", first: ["install"] },
				"...",
			],
			docs,
		),
		[
			"index",
			"Start building: guides guides/install guides/a",
			"Deep: guides/deep/x",
			"faq",
			"Other: other/y",
		],
	);
	// A page is only in the place that names it.
	assert.deepEqual(
		show(
			[{ folder: "/guides/", first: ["install", "index"] }, "guides/a"],
			docs,
		),
		["Guides: guides/install guides", "Deep: guides/deep/x", "guides/a"],
	);
	assert.deepEqual(show(["...", { folder: "guides/deep" }], docs), [
		"index faq",
		"Guides: guides guides/a guides/install",
		"Other: other/y",
		"Deep: guides/deep/x",
	]);
});

test("pages listed by hand keep their order, and others stay out", () => {
	const docs = plain("index", "a", "b", "guides/x");
	assert.deepEqual(
		show(["b", { label: "Mine", pages: ["guides/x", "a"] }, "index"], docs),
		["b", "Mine: guides/x a", "index"],
	);
});

test("sections share the pages", () => {
	const docs = plain(
		"index",
		"changelog",
		"components/index",
		"components/basics/button",
		"components/basics/new/x",
		"writing/pages",
	);
	assert.deepEqual(
		show(
			[
				{ label: "Docs" },
				{ label: "Components", folder: "components" },
				{ label: "New", folder: "components/basics/new" },
				{ label: "Changelog", groups: ["changelog"] },
			],
			docs,
		),
		[
			["index", "Writing: writing/pages"],
			["components", "Basics: components/basics/button"],
			["components/basics/new/x"],
			["changelog"],
		],
	);
});

test("mistakes in the config have a message", () => {
	const docs = plain("index", "guides/a");
	assert.throws(() => show(["nope"], docs), /"nope".*no such file in content/);
	assert.throws(
		() => show([{ folder: "guides", first: ["b"] }], docs),
		/"guides\/b"/,
	);
	assert.throws(() => show([{ folder: "gone" }], docs), /content\/gone/);
	assert.throws(
		() => show([{ folder: "guides" }, { folder: "guides" }], docs),
		/two places/,
	);
	assert.throws(() => show(["...", "..."], docs), /Two places/);
	assert.throws(
		() => show([{ label: "A" }, { label: "B" }], docs),
		/Two places/,
	);
	// A version that borrows the sections doesn't need every page of them.
	assert.deepEqual(
		show(["nope", { folder: "gone", first: ["b"] }, "..."], docs, true),
		["index", "Guides: guides/a"],
	);
});
