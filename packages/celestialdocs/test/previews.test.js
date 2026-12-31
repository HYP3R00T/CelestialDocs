import assert from "node:assert/strict";
import { test } from "node:test";
import { findPreviews } from "../lib/previews.js";

test("only blocks marked preview are found, with their place and heading", () => {
	const found = findPreviews(
		[
			"## One",
			"```astro preview small height=300",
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
			code: "<A />",
			line: 2,
			length: 3,
			title: "One",
			height: 300,
			small: true,
		},
		{
			code: "<C />\n```",
			line: 14,
			length: 4,
			title: "Mine",
			height: undefined,
			small: false,
		},
	]);
});
