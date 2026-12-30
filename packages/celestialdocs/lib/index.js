import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadConfig } from "./load-config.js";

export { defineConfig } from "./define-config.js";

const virtualId = "virtual:celestialdocs/config";

/**
 * Marks code blocks for the styles in `prose.css`: a `title="file.ts"` from the
 * code fence, and one-line shell commands, which get a prompt.
 *
 * @type {import("astro").ShikiConfig["transformers"]}
 */
const transformers = [
	{
		name: "celestialdocs:code-blocks",
		pre(node) {
			const title = this.options.meta?.__raw?.match(/title="([^"]+)"/)?.[1];
			if (title) node.properties["data-title"] = title;

			const isShell = ["sh", "bash", "shell"].includes(this.options.lang);
			if (isShell && !this.source.trim().includes("\n")) {
				node.properties["data-prompt"] = "";
			}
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
				const project = await loadConfig(fileURLToPath(config.root));
				for (const file of project.files) addWatchFile(file);

				const site = project.config.site ?? config.site;

				updateConfig({
					site,
					prefetch: true,
					devToolbar: { enabled: false },
					integrations: [mdx(), ...(site ? [sitemap()] : [])],
					markdown: {
						shikiConfig: {
							themes: { light: "github-light", dark: "vesper" },
							defaultColor: false,
							transformers,
						},
					},
					vite: {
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
