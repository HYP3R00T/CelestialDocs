import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { searchForWorkspaceRoot } from "vite";
import { loadConfig } from "./load-config.js";

export { defineConfig } from "./define-config.js";

const virtualId = "virtual:celestialdocs/config";

/**
 * Folders that the dev server may read. The website and its fonts are outside
 * the project when the `celestialdocs` command is installed on its own.
 *
 * @param {string} root
 */
const readable = (root) => [
	searchForWorkspaceRoot(root),
	fileURLToPath(new URL("../src", import.meta.url)),
	...["geist", "geist-mono"].map((font) =>
		fileURLToPath(
			new URL(".", import.meta.resolve(`@fontsource-variable/${font}`)),
		),
	),
];

/** @typedef {NonNullable<import("astro").ShikiConfig["transformers"]>[number]} Transformer */
/** @typedef {Parameters<NonNullable<Transformer["pre"]>>[0]} Element */

/**
 * @param {string} tagName
 * @param {Record<string, string>} properties
 * @param {Element["children"]} children
 * @returns {Element}
 */
const element = (tagName, properties, ...children) => ({
	type: "element",
	tagName,
	properties,
	children,
});

/** @param {string} value @returns {Element["children"][number]} */
const text = (value) => ({ type: "text", value });

/** @param {string} name */
const glyph = (name) =>
	element("span", {
		class: "glyph",
		"data-glyph": name,
		"aria-hidden": "true",
	});

/**
 * Puts each code block in a figure with a copy button, styled in `prose.css`.
 * A `title="file.ts"` from the code fence and shell commands get a caption, and
 * one-line commands get a prompt.
 *
 * @type {import("astro").ShikiConfig["transformers"]}
 */
const transformers = [
	{
		name: "celestialdocs:code-blocks",
		root(root) {
			const [pre] = root.children;
			if (pre?.type !== "element") return;

			const title = this.options.meta?.__raw?.match(/title="([^"]+)"/)?.[1];
			const isShell = ["sh", "bash", "shell"].includes(this.options.lang);
			const isTerminal = isShell && !title;
			if (isShell && !this.source.trim().includes("\n")) {
				pre.properties["data-prompt"] = "";
			}

			const label = isTerminal
				? [element("span", { "data-copy-label": "" }, text("Copy"))]
				: [];
			const copy = element(
				"button",
				{ type: "button", "data-copy-code": "", "aria-label": "Copy code" },
				glyph("copy"),
				...label,
			);
			const caption =
				(title || isTerminal) &&
				element(
					"figcaption",
					{},
					element(
						"span",
						{ class: "code-tile" },
						glyph(isShell ? "terminal" : "file"),
					),
					element("span", { class: "code-title" }, text(title ?? "Terminal")),
					copy,
				);
			root.children = [
				element(
					"figure",
					{ class: isTerminal ? "code-block is-terminal" : "code-block" },
					...(caption ? [caption, pre] : [pre, copy]),
				),
			];
		},
	},
];

/**
 * Connects the website in `src/` to a project's config and content.
 *
 * @returns {import("astro").AstroIntegration}
 */
export default function celestialdocs() {
	return {
		name: "celestialdocs",
		hooks: {
			// The config is read here, not by the caller, so that a dev server
			// restart picks up edits to it.
			"astro:config:setup": async ({ config, updateConfig, addWatchFile }) => {
				const root = fileURLToPath(config.root);
				const project = await loadConfig(root);
				for (const file of project.files) addWatchFile(file);

				const site = project.config.site ?? config.site;

				// The sitemap leads to the stable version only.
				const others = project.config.versions.filter(({ folder }) => folder);
				const isListed = (/** @type {string} */ page) =>
					!others.some(({ folder }) =>
						new URL(page).pathname.startsWith(`/docs/${folder}/`),
					);

				updateConfig({
					site,
					prefetch: true,
					devToolbar: { enabled: false },
					integrations: [
						mdx(),
						...(site ? [sitemap({ filter: isListed })] : []),
					],
					markdown: {
						shikiConfig: {
							themes: { light: "github-light", dark: "vesper" },
							defaultColor: false,
							transformers,
						},
					},
					vite: {
						server: { fs: { allow: readable(root) } },
						plugins: [
							tailwindcss(),
							{
								// Astro's generated modules import "astro/…" as if from the
								// project, which doesn't have it when pnpm installs this package.
								name: "celestialdocs:resolve-astro",
								enforce: "pre",
								resolveId(id, _importer, options) {
									if (!/^astro(\/|$)/.test(id)) return;
									return this.resolve(id, fileURLToPath(import.meta.url), {
										...options,
										skipSelf: true,
									});
								},
							},
							{
								// Astro pre-bundles these for its dev toolbar, which is off here.
								// Vite looks for them in the project, where pnpm doesn't put them.
								name: "celestialdocs:skip-toolbar-dependencies",
								enforce: "post",
								configEnvironment(_name, options) {
									const { optimizeDeps } = options;
									if (!optimizeDeps?.include) return;
									optimizeDeps.include = optimizeDeps.include.filter(
										(id) =>
											!/^astro( > |\/runtime\/client\/dev-toolbar)/.test(id),
									);
								},
							},
							{
								name: "celestialdocs:config",
								resolveId(id) {
									if (id === virtualId) return `\0${virtualId}`;
								},
								load(id) {
									if (id === `\0${virtualId}`) {
										return `export default ${JSON.stringify(project.config)}`;
									}
								},
							},
						],
					},
				});
			},
		},
	};
}
