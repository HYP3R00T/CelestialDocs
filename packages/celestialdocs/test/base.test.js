import assert from "node:assert/strict";
import { test } from "node:test";
import { addBase, baseOf, withBase } from "../src/integration/base.js";

test("the folder comes from the address of the website", () => {
	assert.equal(baseOf("https://example.github.io/stargazer/"), "/stargazer");
	assert.equal(baseOf("https://docs.example.com"), "");
	assert.equal(baseOf(undefined), "");
	assert.throws(() => baseOf("example.com"), /Write the whole address/);
});

test("only addresses within the website get the folder", () => {
	const add = (/** @type {string} */ address) =>
		withBase(address, "/stargazer");
	assert.equal(add("/docs#start"), "/stargazer/docs#start");
	assert.equal(add("/"), "/stargazer/");
	assert.equal(add("/stargazers"), "/stargazer/stargazers");
	for (const same of [
		"/stargazer/docs",
		"/stargazer",
		"//example.com",
		"https://example.com/docs",
		"#start",
		"install",
	])
		assert.equal(add(same), same);
	assert.equal(withBase("/docs", "/"), "/docs");
});

test("a website can be in a folder named docs", () => {
	assert.equal(withBase("/docs/install", "/docs"), "/docs/docs/install");
	assert.equal(withBase("/docs/_astro/a.css", "/docs"), "/docs/_astro/a.css");
});

test("a page changes in its tags, and not in its text and scripts", () => {
	const page = [
		`<a class="a > b" href="/docs">href="/docs"</a>`,
		`<img src='/a.png' srcset="/a.png 1x, /b.png 2x" alt="src='/a'">`,
		`<i style="mask: url(/logo.svg) center"></i>`,
		`<script data-a=">" src="/x.js">'<a href="/docs">'</script>`,
		`<!-- <a href="/docs"> -->`,
	].join("\n");
	assert.equal(
		addBase(page, "/s"),
		[
			`<a class="a > b" href="/s/docs">href="/docs"</a>`,
			`<img src='/s/a.png' srcset="/s/a.png 1x, /s/b.png 2x" alt="src='/a'">`,
			`<i style="mask: url(/s/logo.svg) center"></i>`,
			`<script data-a=">" src="/s/x.js">'<a href="/docs">'</script>`,
			`<!-- <a href="/docs"> -->`,
		].join("\n"),
	);
});
