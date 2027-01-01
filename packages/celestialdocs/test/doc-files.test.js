import assert from "node:assert/strict";
import { test } from "node:test";
import { docId } from "../src/integration/doc-files.js";

const folders = { contentDir: "/site/content", versionsDir: "/site/versions" };

test("a file's place decides its address", () => {
	const id = (/** @type {string} */ file) => docId(`/site/${file}`, folders);
	assert.equal(id("content/index.mdx"), "index");
	assert.equal(id("content/guides/First night.md"), "guides/first-night");
	assert.equal(id("content/guides/index.mdx"), "guides");
	assert.equal(id("versions/v1.3/index.mdx"), "v1.3");
	assert.equal(id("versions/v1.3/guides/deploy.mdx"), "v1.3/guides/deploy");
});
