import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { baseOf } from "./base.js";
import {
	describePage,
	finishPages,
	imageFolder,
	toPng,
} from "./built-pages.js";
import { transformers } from "./code.js";
import { docAddresses } from "./doc-files.js";
import { checkIcons, loadIcons } from "./icons.js";
import { loadConfig } from "./load-config.js";
import { findPages, homeFiles } from "./pages.js";
import { previews } from "./previews.js";
import { resolveRedirects } from "./redirects.js";

export { defineConfig } from "./define-config.js";

const source = fileURLToPath(new URL("..", import.meta.url));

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

/**
 * The config of the project, once Astro has started. Package mode needs it to
 * know which pages to add.
 *
 * @type {import("./types.ts").ResolvedConfig | undefined}
 */
export let settings;

/** @type {(address: string) => ReturnType<typeof describePage> | undefined} */
let readPage = () => undefined;

/**
 * The finished pages say themselves whether they are hidden, or a copy of
 * another one, so the sitemap follows them.
 *
 * @type {import("@astrojs/sitemap").SitemapOptions}
 */
export const sitemapOptions = {
	filter(address) {
		const page = readPage(address);
		if (!page) return true;
		return !page.isHidden && [address, ""].includes(page.canonical);
	},
	serialize: (item) => ({ ...item, lastmod: readPage(item.url)?.modified }),
};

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
	/** @type {Omit<Parameters<typeof finishPages>[0], "folder" | "warn">} */
	let finish;

	return {
		name: "celestialdocs",
		hooks: {
			"astro:server:setup": ({ server }) => {
				watcher = server.watcher;
				// After an edit to the config there is a new watcher, and no
				// "astro:server:start". The file is there by then.
				watcher.add(moduleList);
				// A build draws the pictures at its end. Here, one is drawn when
				// someone opens it.
				server.middlewares.use(async (request, response, next) => {
					const { base, look, sharp } = finish;
					const start = base + imageFolder;
					const [address] = (request.url ?? "").split("?");
					const local = server.resolvedUrls?.local[0];
					if (!sharp || !local || !address.startsWith(start)) return next();
					const name = address.slice(start.length).replace(/\.png$/, "");
					const page = `${base}/${name === "index" ? "" : name}`;
					const { ok, text } = await fetch(new URL(page, local)).then(
						async (found) => ({ ok: found.ok, text: await found.text() }),
					);
					if (!ok) return next();
					response.setHeader("Content-Type", "image/png");
					response.end(await toPng(describePage(text), look, sharp));
				});
			},
			"astro:build:done": ({ dir, logger }) =>
				finishPages({
					...finish,
					folder: fileURLToPath(dir),
					warn: (message) => logger.warn(message),
				}),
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
				command,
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

				settings = project.config;

				// In source mode, this code is in the project, and its pages are in
				// `src`. In package mode, they are next to the config file.
				const isSource =
					path.resolve(fileURLToPath(config.srcDir)) === path.resolve(source);
				const home = isSource ? path.resolve(source) : root;
				const pagesDir = path.join(home, "pages");

				const { ai } = project.config;
				const redirects = resolveRedirects(
					project.config.redirects,
					new Set([
						...docAddresses(project.config),
						...[...findPages(home).addresses.keys()].map(
							(address) => `/${address}`,
						),
					]),
				);
				project.config.redirects = Object.fromEntries(redirects);
				for (const pattern of redirects.keys()) {
					injectRoute({
						pattern,
						entrypoint: path.join(source, "integration/routes/redirect.astro"),
					});
				}

				injectRoute({
					pattern: "/previews/[...preview]",
					entrypoint: path.join(source, "integration/routes/preview.astro"),
				});

				const site = project.config.site ?? config.site;
				// The address can have a folder, which Astro wants on its own.
				const base = baseOf(project.config.site) || config.base;
				const folder = base.replace(/^\/*/, "/").replace(/\/+$/, "");
				const origin = site && new URL(site).origin;
				const sharp = findSharp();
				project.config.drawsImages &&= Boolean(site && sharp);
				if (command === "build" && !site) {
					logger.warn(
						'"site" is missing in the config. Without it there is no sitemap, search engines don\'t learn the main address of each page, link previews have no picture, and llms.txt has addresses without the name of the website. Set it to the address where people will find the website, such as "https://docs.example.com".',
					);
				}

				// Files in `public` are the owner's, so Astro takes them over ours.
				const isOwn = (/** @type {string} */ name) =>
					existsSync(fileURLToPath(new URL(name, config.publicDir)));
				const asks = ai.training !== undefined || ai.answers === false;
				if (folder) {
					// Crawlers only read the one at the top of a domain.
					if (asks) {
						logger.warn(
							`"ai" in the config can't reach most AI companies, because they only read ${origin}/robots.txt, and this website is in the folder "${folder}". Put the rules there yourself. Only Bing finds them in the pages.`,
						);
					}
				} else if (asks && isOwn("robots.txt")) {
					logger.warn(
						'"ai" in the config doesn\'t change your own "public/robots.txt". Add the rules there, or remove the file to get one with them.',
					);
				}

				const logo = project.config.logo?.endsWith(".svg")
					? fileURLToPath(new URL(`.${project.config.logo}`, config.publicDir))
					: "";
				finish = {
					base: folder,
					origin,
					sharp: project.config.drawsImages ? sharp : undefined,
					look: {
						name: project.config.name,
						address: site?.replace(/^https?:\/\/|\/+$/g, ""),
						logo: existsSync(logo) ? readFileSync(logo, "utf8") : undefined,
						colors: project.pictureColors,
					},
				};

				/** @type {Record<string, string>} */
				const modules = {
					"virtual:celestialdocs/icons": `export default ${JSON.stringify(iconFiles)}`,
					"virtual:celestialdocs/config": `export default ${JSON.stringify(project.config)}`,
				};

				if (folder) {
					addMiddleware({
						order: "pre",
						entrypoint: path.join(source, "integration/routes/base.ts"),
					});
				}

				readPage = (address) => {
					const file = path.join(
						fileURLToPath(config.outDir),
						decodeURI(new URL(address).pathname.slice(folder.length)),
						"index.html",
					);
					return existsSync(file)
						? describePage(readFileSync(file, "utf8"))
						: undefined;
				};

				updateConfig({
					site: origin,
					base,
					prefetch: true,
					devToolbar: { enabled: false },
					markdown: {
						shikiConfig: {
							themes: project.config.codeThemes,
							defaultColor: false,
							transformers,
						},
					},
					vite: {
						plugins: [
							...previews({
								contentDir: project.config.contentDir,
								versionsDir: project.config.versionsDir,
								pagesDir,
								homes: homeFiles(isSource ? pagesDir : root),
							}),
							{
								// Adds the colors, and finds the Tailwind CSS classes in the
								// documentation. It has to run before Tailwind CSS does.
								name: "celestialdocs:project-styles",
								enforce: "pre",
								transform: {
									order: "pre",
									handler(code, id) {
										if (
											path.normalize(id) !==
											path.join(source, "styles/global.css")
										)
											return;
										const { contentDir, versionsDir } = project.config;
										const folders = [contentDir, versionsDir].map(
											(folder) =>
												`@source ${JSON.stringify(folder.replaceAll("\\", "/"))};`,
										);
										return `${code}\n${folders.join("\n")}\n${project.css}\n`;
									},
								},
								// Tailwind CSS only watches the files that it knows, so let it
								// look again when there is a new one.
								configureServer({ watcher }) {
									const styles = path.join(source, "styles/global.css");
									watcher.on("add", (file) => {
										if (/\.(astro|mdx?)$/.test(file)) {
											watcher.emit("change", styles);
										}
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
								name: "celestialdocs:modules",
								enforce: "pre",
								resolveId(id) {
									if (id in modules) return `\0${id}`;
								},
								load(id) {
									if (id.startsWith("\0")) return modules[id.slice(1)];
								},
							},
						],
					},
				});
			},
		},
	};
}
