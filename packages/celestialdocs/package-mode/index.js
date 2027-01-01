// What only package mode needs. The website is the same in both modes, but here
// it is outside the project: Astro doesn't find its pages by itself, and the
// project may have none of the packages that it uses.
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchForWorkspaceRoot } from "vite";
import { settings } from "../src/integration/index.js";
import { findPages, homeFiles, isPage } from "../src/integration/pages.js";

/** @param {string} address */
const here = (address) => fileURLToPath(new URL(address, import.meta.url));
const source = here("../src");

/** What a project's own pages import, by the name they use for it. */
const components = "celestialdocs/components";
const markdownPages = "virtual:celestialdocs/pages";

/**
 * Runs the website for a project that only has its pages and its config file.
 *
 * @returns {import("astro").AstroIntegration}
 */
export default function packageMode() {
	return {
		name: "celestialdocs:package-mode",
		hooks: {
			"astro:config:setup": async ({ config, updateConfig }) => {
				// Read again at every start, because Tailwind CSS remembers the files
				// of the server it was made for.
				const file = new URL("../astro.config.mjs", import.meta.url);
				/** @type {{ default: { integrations: import("astro").AstroIntegration[], vite: import("vite").UserConfig } }} */
				const { default: shared } = await import(`${file}?${Date.now()}`);
				// The sitemap warns about a missing address, and so do we.
				const isSitemap = (/** @type {{ name: string }} */ { name }) =>
					name === "@astrojs/sitemap";
				updateConfig({
					integrations: [
						...shared.integrations.filter((item) => !isSitemap(item)),
						addPages(shared.integrations.filter(isSitemap)),
					],
					vite: shared.vite,
				});
				updateConfig({ vite: outside(fileURLToPath(config.root)) });
			},
		},
	};
}

/**
 * Adds the project's own pages, and then those of the website that the project
 * doesn't replace. Comes after the shared config, which reads the settings.
 *
 * @param {import("astro").AstroIntegration[]} sitemap Only for a website that
 * has its address in the config.
 * @returns {import("astro").AstroIntegration}
 */
function addPages(sitemap) {
	return {
		name: "celestialdocs:pages",
		hooks: {
			"astro:config:setup": ({
				config,
				updateConfig,
				addWatchFile,
				injectRoute,
			}) => {
				const root = fileURLToPath(config.root);
				const pagesDir = path.join(root, "pages");
				const pages = findPages(root);
				addWatchFile(pagesDir);
				for (const page of pages.astro) injectRoute(page);
				if (pages.markdown.length > 0) {
					injectRoute({
						pattern: "/[...page]",
						entrypoint: here("markdown.astro"),
					});
				}
				if (!pages.addresses.has("")) {
					injectRoute({ pattern: "/", entrypoint: here("index.astro") });
				}

				const own = path.join(source, "pages");
				const names = readdirSync(own, { recursive: true, encoding: "utf8" });
				for (const name of names.sort()) {
					const address = name
						.replace(/\.(astro|ts)$/, "")
						.replaceAll(path.sep, "/");
					// Folders have no extension to take away.
					if (address === name.replaceAll(path.sep, "/")) continue;
					if (pages.addresses.has(address) || isLeftOut(address, config)) {
						continue;
					}
					injectRoute({
						pattern: `/${address}`,
						entrypoint: path.join(own, name),
					});
				}

				const list = [
					...pages.markdown.map(
						({ file }, index) =>
							`import * as page${index} from ${JSON.stringify(file)};`,
					),
					`export default [${pages.markdown.map(({ address }, index) => `{ address: ${JSON.stringify(address)}, ...page${index} }`)}];`,
				].join("\n");

				updateConfig({
					integrations: config.site ? sitemap : [],
					vite: {
						plugins: [
							{
								name: "celestialdocs:markdown-pages",
								enforce: "pre",
								resolveId(id) {
									if (id === markdownPages) return `\0${id}`;
								},
								load(id) {
									if (id === `\0${markdownPages}`) return list;
								},
							},
							{
								// Routes are set when the server starts, so restart it when a
								// page is added or removed.
								name: "celestialdocs:watch-pages",
								configureServer({ watcher }) {
									const update = (/** @type {string} */ file) => {
										if (
											isPage(pagesDir, file) ||
											homeFiles(root).includes(file)
										)
											watcher.emit("change", pagesDir);
									};
									watcher.on("add", update);
									watcher.on("unlink", update);
								},
							},
						],
					},
				});
			},
		},
	};
}

/**
 * Files for search engines and AI tools that this website doesn't have. They
 * would answer with an error, and Astro would warn about each one.
 *
 * @param {string} address
 * @param {import("astro").AstroConfig} config
 */
function isLeftOut(address, { base, publicDir }) {
	// Files in `public` are the owner's, so they win.
	if (existsSync(fileURLToPath(new URL(address, publicDir)))) return true;
	// Crawlers only read the one at the top of a domain.
	if (address === "robots.txt") return base.replaceAll("/", "") !== "";
	if (!/(^|\/)llms(-full)?\.txt$/.test(address) || !settings) return false;
	return settings.docs.length === 0 || settings.ai.answers === false;
}

/**
 * Lets Vite work with a website that is outside the project, such as when the
 * `celestialdocs` command is installed on its own.
 *
 * @param {string} root
 * @returns {import("vite").UserConfig}
 */
const outside = (root) => ({
	server: {
		fs: {
			allow: [
				searchForWorkspaceRoot(root),
				source,
				here("."),
				...["geist", "geist-mono"].map((font) =>
					fileURLToPath(
						new URL(".", import.meta.resolve(`@fontsource-variable/${font}`)),
					),
				),
			],
		},
	},
	// Astro only finds this package by itself in an ordinary project.
	ssr: { noExternal: ["celestialdocs"] },
	plugins: [
		{
			// Finds the Tailwind CSS classes in the project's own files.
			name: "celestialdocs:project-classes",
			enforce: "pre",
			transform: {
				order: "pre",
				handler(code, id) {
					if (path.normalize(id) !== path.join(source, "styles/global.css"))
						return;
					const folders = ["index.{astro,mdx,md}", "pages", "components"].map(
						(name) =>
							`@source ${JSON.stringify(path.join(root, name).replaceAll("\\", "/"))};`,
					);
					return `${code}\n${folders.join("\n")}\n`;
				},
			},
		},
		{
			// Astro's generated modules import "astro/…" as if from the project,
			// which doesn't have it when pnpm installs this package.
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
			// The project may not have the package either.
			name: "celestialdocs:resolve-components",
			enforce: "pre",
			resolveId(id) {
				if (id === components) return path.join(source, "components/index.ts");
			},
		},
		{
			// Astro pre-bundles these for its dev toolbar, which is off here. Vite
			// looks for them in the project, where pnpm doesn't put them.
			name: "celestialdocs:skip-toolbar-dependencies",
			enforce: "post",
			configEnvironment(_name, { optimizeDeps }) {
				if (!optimizeDeps?.include) return;
				optimizeDeps.include = optimizeDeps.include.filter(
					(id) => !/^astro( > |\/runtime\/client\/dev-toolbar)/.test(id),
				);
			},
		},
	],
});
