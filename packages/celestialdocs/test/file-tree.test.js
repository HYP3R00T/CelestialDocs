import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileTree } from "../src/lib/file-tree.ts";

test("a list becomes files and folders, with comments and marks", () => {
	const [root, readme] = readFileTree(`<ul>
<li>docs/ Your <em>website</em>
<ul>
<li><strong>index.mdx</strong> The first page</li>
<li>public/</li>
<li>…</li>
</ul>
</li>
<li>README.md</li>
</ul>`);
	assert.equal(root.name, "docs/");
	assert.equal(root.comment, "Your <em>website</em>");
	assert.ok(root.isFolder);
	const [index, folder, rest] = root.files;
	assert.deepEqual(
		[index.name, index.comment, index.isMarked, index.isFolder],
		["index.mdx", "The first page", true, false],
	);
	assert.ok(folder.isFolder && !folder.isMarked);
	assert.ok(rest.isPlaceholder && !rest.icon);
	assert.deepEqual([readme.icon, readme.comment], ["document-text", ""]);
});

test("a name in backticks can have spaces, and lines can be paragraphs", () => {
	const files = readFileTree(
		"<ul><li><p><code>First Night.mdx</code> Notes</p></li><li><p><strong><code>[...slug]</code></strong>/ Pages</p></li><li><p>lib</p><ul><li><p>a.ts</p></li></ul></li></ul>",
	);
	assert.deepEqual(
		files.map(({ name, comment, isFolder, isMarked }) => [
			name,
			comment,
			isFolder,
			isMarked,
		]),
		[
			["First Night.mdx", "Notes", false, false],
			["[...slug]/", "Pages", true, true],
			["lib", "", true, false],
		],
	);
	assert.equal(files[2].files[0].icon, "document-code");
});
