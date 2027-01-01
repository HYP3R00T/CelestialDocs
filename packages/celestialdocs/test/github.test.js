import assert from "node:assert/strict";
import { test } from "node:test";
import { repositoryOf, shorten } from "../src/integration/github.js";

test("finds the repository in its address", () => {
	for (const address of [
		"https://github.com/example/star.gazer",
		"https://github.com/example/star.gazer/",
		"https://www.github.com/example/star.gazer.git",
	]) {
		assert.equal(repositoryOf(address), "example/star.gazer");
	}
	for (const address of [
		undefined,
		"https://github.com/example",
		"https://gitlab.com/example/stargazer",
		"https://github.com/example/stargazer/tree/main",
	]) {
		assert.equal(repositoryOf(address), undefined);
	}
});

test("shortens large numbers", () => {
	const short = [0, 999, 1000, 1234, 12_345, 123_456, 1_250_000].map(shorten);
	assert.deepEqual(short, ["0", "999", "1k", "1.2k", "12.3k", "123k", "1m"]);
});
