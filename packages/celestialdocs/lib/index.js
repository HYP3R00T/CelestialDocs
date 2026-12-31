import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { searchForWorkspaceRoot } from "vite";
import { baseOf } from "./base.js";
import { transformers } from "./code.js";
import { checkIcons, loadIcons } from "./icons.js";
import { loadConfig } from "./load-config.js";
import { findPages, homeFiles, isPage } from "./pages.js";
import { previews } from "./previews.js";

export { defineConfig } from "./define-config.js";

const source = fileURLToPath(new URL("../src", import.meta.url));

const iconFiles = {
	fluent: createRequire(import.meta.url).resolve(
		"@iconify-json/fluent/icons.json",
	),
	own: path.join(source, "assets/icons"),
};

/**
 * The tool that makes images smaller. It comes with Astro, but a build looks for
 * it in the project, where pnpm doesn't put it.
 */
function findSharp() {
	try {
		const from = createRequire(import.meta.resolve("astro"));
		return pathToFileURL(from.resolve("sharp")).href;
	} catch {
		// Astro then explains what is missing, if there are images at all.
		return;
	}
}

/** What a project's own pages import, by the name they use for it. */
const components = "celestialdocs/components";

/**
 * Folders that the dev server may read. The website and its fonts are outside
 * the project when the `celestialdocs` command is installed on its own.
 *
 * @param {string} root
 */
const readable = (root) => [
	searchForWorkspaceRoot(root),
	source,
	...["geist", "geist-mono"].map((font) =>
		fileURLToPath(
			new URL(".", import.meta.resolve(`@fontsource-variable/${font}`)),
		),
	),
];

/**
 * Connects the website in `src/` to a project's config and content.
 *
 * @returns {import("astro").AstroIntegration}
 */
export default function celestialdocs() {
	/** @type {import("vite").FSWatcher | undefined} */
	let watcher;
	/** @type {string} */
	let moduleList;

	return {
		name: "celestialdocs",
		hooks: {
			"astro:server:setup": ({ server }) => {
				watcher = server.watcher;
			},
			// Astro lists the MDX files in a file of its own. In a new project, that
			// file is written too late for Vite to watch it by itself, and a page added
			// then would give an error until the server restarts.
			"astro:server:start": () => {
				watcher?.add(moduleList);
			},
			// The config is read here, not by the caller, so that a dev server
			// restart picks up edits to it.
			"astro:config:setup": async ({
				config,
				updateConfig,
				addWatchFile,
				addMiddleware,
				injectRoute,
				logger,
			}) => {
				const root = fileURLToPath(config.root);
				moduleList = path.join(root, ".astro/dev-content-modules.mjs");
				const project = await loadConfig(root);
				checkIcons(loadIcons(iconFiles.fluent, iconFiles.own), project.config);
				for (const file of project.files) addWatchFile(file);
				for (const warning of project.warnings) logger.warn(warning);

				const pagesDir = path.join(root, "pages");
				const pages = findPages(root);
				addWatchFile(pagesDir);
				for (const page of pages.astro) injectRoute(page);
				if (pages.markdown.length > 0) {
					injectRoute({
						pattern: "/[...page]",
						entrypoint: path.join(source, "defaults/markdown.astro"),
					});
				}
				// Pages that every website has, unless the project brings its own.
				const own = fileURLToPath(new URL("pages", config.srcDir));
				// In source mode, the website's code is in the project itself.
				const isSource = path.relative(root, own) === path.join("src", "pages");
				for (const name of ["index", "404"]) {
					const address = name === "index" ? "" : name;
					const isTaken =
						pages.addresses.has(address) ||
						[".astro", ".mdx", ".md"].some((extension) =>
							existsSync(path.join(own, name + extension)),
						);
					if (isTaken) continue;
					injectRoute({
						pattern: `/${address}`,
						entrypoint: path.join(source, `defaults/${name}.astro`),
					});
				}

				injectRoute({
					pattern: "/previews/[...preview]",
					entrypoint: path.join(source, "defaults/preview.astro"),
				});

				/** @type {Record<string, string>} */
				const modules = {
					"virtual:celestialdocs/icons": `export default ${JSON.stringify(iconFiles)}`,
					"virtual:celestialdocs/config": `export default ${JSON.stringify(project.config)}`,
					"virtual:celestialdocs/pages": [
						...pages.markdown.map(
							({ file }, index) =>
								`import * as page${index} from ${JSON.stringify(file)};`,
						),
						`export default [${pages.markdown.map(({ address }, index) => `{ address: ${JSON.stringify(address)}, ...page${index} }`)}];`,
					].join("\n"),
				};

				const site = project.config.site ?? config.site;
				// The address can have a folder, which Astro wants on its own.
				const base = baseOf(project.config.site) || config.base;
				const folder = base.replace(/^\/*|\/+$/g, "/").slice(0, -1);
				if (folder) {
					addMiddleware({
						order: "pre",
						entrypoint: path.join(source, "defaults/base.ts"),
					});
				}

				// The sitemap leads to the stable version only, and leaves out hidden pages.
				const others = project.config.versions.filter(({ folder }) => folder);
				const isListed = (/** @type {string} */ page) => {
					const pathname = new URL(page).pathname.slice(folder.length);
					if (
						others.some(({ folder }) => pathname.startsWith(`/docs/${folder}/`))
					)
						return false;
					const file = path.join(
						fileURLToPath(config.outDir),
						decodeURI(pathname),
						"index.html",
					);
					return (
						!existsSync(file) ||
						!readFileSync(file, "utf8").includes('<meta name="robots"')
					);
				};

				updateConfig({
					site: site && new URL(site).origin,
					base,
					prefetch: true,
					devToolbar: { enabled: false },
					integrations: [
						mdx(),
						...(site ? [sitemap({ filter: isListed })] : []),
					],
					markdown: {
						shikiConfig: {
							themes: project.config.codeThemes,
							defaultColor: false,
							transformers,
						},
					},
					vite: {
						server: { fs: { allow: readable(root) } },
						// Astro only finds this package by itself in an ordinary project.
						ssr: { noExternal: ["celestialdocs"] },
						plugins: [
							...previews({
								contentDir: project.config.contentDir,
								versionsDir: project.config.versionsDir,
								pagesDir: isSource ? own : pagesDir,
								homes: homeFiles(isSource ? own : root),
							}),
							{
								// Adds the colors, and finds the Tailwind CSS classes in a
								// project's own files.
								name: "celestialdocs:project-styles",
								enforce: "pre",
								transform(code, id) {
									if (
										path.normalize(id) !==
										path.join(source, "styles/global.css")
									)
										return;
									const folders = [
										"index.{astro,mdx,md}",
										"pages",
										"components",
										project.config.contentDir,
										project.config.versionsDir,
									].map(
										(name) =>
											`@source ${JSON.stringify(path.resolve(root, name).replaceAll("\\", "/"))};`,
									);
									return `${code}\n${folders.join("\n")}\n${project.css}\n`;
								},
							},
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
								name: "celestialdocs:resolve-sharp",
								enforce: "pre",
								resolveId(id) {
									const file = id === "sharp" && findSharp();
									if (file) return { id: file, external: true };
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
								name: "celestialdocs:modules",
								enforce: "pre",
								resolveId(id) {
									if (id in modules) return `\0${id}`;
									// The project may not have the package, when the command is
									// installed on its own.
									if (id === components) {
										return path.join(source, "components/index.ts");
									}
								},
								load(id) {
									if (id.startsWith("\0")) return modules[id.slice(1)];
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
