import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { checkOptions, options } from "../src/integration/options.js";

test("correct options give no warnings", () => {
	const config = {
		name: "Stargazer",
		logo: undefined,
		theme: { mode: "menu", themes: ["nord", { name: "Harbor", dark: {} }] },
		nav: [{ label: "Docs", href: "/docs", icon: "book" }],
		redirects: { "/old": "/docs", "/guide/*": "/docs/guides/*" },
		ai: { training: false },
		docs: [
			{
				label: "Docs",
				icon: "book",
				groups: [
					"index",
					{ label: "Start", pages: ["install"] },
					{ folder: "guides", first: ["one"] },
					"...",
				],
			},
		],
	};
	assert.deepEqual(checkOptions(config), []);
});

test("a misspelled option names the closest one", () => {
	const [first, second, third] = checkOptions({
		name: "Stargazer",
		gitHub: "https://github.com/example/stargazer",
		docs: [{ label: "Docs", icon: "book", groups: [{ label: "A", page: [] }] }],
		footer: [{ title: "More", links: [{ label: "A", url: "/" }] }],
	});
	assert.match(first, /^"gitHub" .* Did you mean "github"\?$/);
	assert.match(second, /^"docs\[0\]\.groups\[0\]\.page" .* "pages"\?$/);
	assert.match(third, /^"footer\[0\]\.links\[0\]\.url" .*: label, href\.$/);
});

test("options that need another theme mode say so", () => {
	assert.match(
		checkOptions({ name: "A", theme: { themes: ["nord"] } })[0],
		/^"theme\.themes" .* "menu" or "toggle-menu"\.$/,
	);
	assert.match(
		checkOptions({
			name: "A",
			theme: { mode: "menu", themes: [], dark: "nord" },
		})[0],
		/^"theme\.dark" .* "toggle"\.$/,
	);
});

test("the list has the same options as the types", () => {
	const file = new URL("../src/integration/types.ts", import.meta.url);
	const { statements } = ts.createSourceFile(
		"types.ts",
		readFileSync(file, "utf8"),
		ts.ScriptTarget.Latest,
	);
	/** @type {Record<string, string[]>} */
	const interfaces = {};
	for (const statement of statements) {
		if (!ts.isInterfaceDeclaration(statement)) continue;
		interfaces[statement.name.text] = statement.members.map((member) =>
			member.name && ts.isIdentifier(member.name) ? member.name.text : "",
		);
	}
	const same = (
		/** @type {unknown} */ value,
		/** @type {string[]} */ ...names
	) =>
		assert.deepEqual(
			Object.keys(/** @type {object} */ (value)).sort(),
			names.flatMap((name) => interfaces[name]).sort(),
		);
	const { theme, docs, versions, nav, ai } = /** @type {any} */ (options);
	same(options, "CelestialConfig");
	same(nav, "Link", "MenuLink");
	same(docs, "DocsSection");
	same(docs.groups({ pages: [] }), "SidebarGroup");
	same(docs.groups({ folder: "" }), "SidebarFolder");
	same(versions, "DocsVersion");
	same(ai, "AiSettings");
	// `accent` works in every mode, so it is not in these two.
	const { accent: _, ...toggle } = theme({});
	const { accent: __, ...list } = theme({ mode: "menu" });
	same(toggle, "ThemeToggle");
	same(list, "ThemeList");
});
