import assert from "node:assert/strict";
import { test } from "node:test";
import { withOwnIds } from "../src/lib/example.ts";

test("an example gets ids of its own, and its links still work", () => {
	assert.equal(
		withOwnIds(
			'<h2 class="a>b" id="tables">T<a href="#tables">#</a></h2><a href="#lists">L</a><button id="t-1" aria-controls="t-1-panel other"></button><div id="t-1-panel" aria-labelledby="t-1"></div>',
			"x-",
		),
		'<h2 class="a>b" id="x-tables">T<a href="#x-tables">#</a></h2><a href="#lists">L</a><button id="x-t-1" aria-controls="x-t-1-panel other"></button><div id="x-t-1-panel" aria-labelledby="x-t-1"></div>',
	);
	// What looks like an id in code is text.
	const code = '<h2 id="a"></h2><code>&#x3C;p id="a"></code>';
	assert.equal(
		withOwnIds(code, "x-"),
		'<h2 id="x-a"></h2><code>&#x3C;p id="a"></code>',
	);
});
