import {
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** @typedef {"package" | "source"} Mode */

/** What source mode copies from the `celestialdocs` package. */
export const sourceEntries = [
	"astro.config.mjs",
	"lib",
	"src",
	"tsconfig.json",
];

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const template = path.join(packageRoot, "template");

// The published package carries a copy of the website. In the repository, the
// website itself is next to this folder.
const bundled = path.join(packageRoot, "source");
const isPublished = existsSync(bundled);
const source = isPublished
	? bundled
	: path.resolve(packageRoot, "../celestialdocs");

/** @type {{ version: string }} */
export const { version } = readJson(path.join(packageRoot, "package.json"));

/**
 * Prepares a website for a project. In package mode it goes in a folder of its
 * own, and the project's `package.json` gets the package and its scripts. In
 * source mode the website has its own `package.json`, so it only needs a folder
 * of its own if the project has one already.
 *
 * Nothing is written until `write` is called. Don't call it with `conflicts`,
 * which are the files that are in the way.
 *
 * @param {object} options
 * @param {string} options.project An absolute path.
 * @param {Mode} options.mode
 * @param {string} [options.into] The website's own folder in the project.
 */
export function planProject({ project, mode, into }) {
	const website =
		/** @type {typeof import("../../celestialdocs/package.json")} */ (
			readJson(path.join(source, "package.json"))
		);
	const manifest = path.join(project, "package.json");
	const isExisting = existsSync(manifest);
	const host = isExisting ? readFileSync(manifest, "utf8") : undefined;
	const folder = path.basename(project);
	const own = into ?? (mode === "package" || isExisting ? "docs" : ".");
	const site = path.join(project, own);

	/** Text files to write, by their path in the website. */
	/** @type {Record<string, string>} */
	const files = {
		"celestialdocs.config.ts": readTemplate("celestialdocs.config.ts").replace(
			'"My project"',
			JSON.stringify(title(folder)),
		),
	};
	/** Files and folders to copy, by their path in the website. */
	/** @type {Record<string, string>} */
	const copies = {
		content: path.join(template, "content"),
		public: path.join(template, "public"),
	};

	/** The project's new `package.json`, in package mode. */
	/** @type {string | undefined} */
	let updated;
	/** Scripts that the project already has for something else. */
	/** @type {string[]} */
	let keptScripts = [];

	if (mode === "package") {
		({ text: updated, keptScripts } = addPackage(
			host ??
				toJson({ name: packageName(folder), private: true, type: "module" }),
			isPublished ? `^${website.version}` : `link:${source}`,
			own,
		));
		files["index.astro"] = readTemplate("index.astro");
		files["tsconfig.json"] = toJson({
			compilerOptions: {
				strict: true,
				target: "ESNext",
				module: "ESNext",
				moduleResolution: "Bundler",
				allowImportingTsExtensions: true,
				verbatimModuleSyntax: true,
				skipLibCheck: true,
				noEmit: true,
			},
			include: ["**/*"],
			exclude: ["dist"],
		});
	} else {
		const { "create-celestialdocs": _, ...dependencies } = website.dependencies;
		files["package.json"] = toJson({
			name: packageName(own === "." ? folder : `${folder}-${own}`),
			private: true,
			type: "module",
			engines: website.engines,
			scripts: {
				dev: "astro dev",
				build: "astro build",
				preview: "astro preview",
				typecheck: "astro check",
			},
			dependencies,
			devDependencies: website.devDependencies,
		});
		// There is no `celestialdocs` package here, so import the copied files.
		files["celestialdocs.config.ts"] = files["celestialdocs.config.ts"].replace(
			"celestialdocs/config",
			"./lib/define-config.js",
		);
		files["src/pages/index.astro"] = readTemplate("index.astro")
			.replace("celestialdocs/components", "../components/index.ts")
			.replace("text in index.astro", "text in src/pages/index.astro");
		files["content/index.mdx"] = readTemplate("content/index.mdx").replace(
			"`index.astro`",
			"`src/pages/index.astro`",
		);
		for (const entry of sourceEntries) copies[entry] = path.join(source, entry);
		copies["LICENSE-celestialdocs"] = path.join(packageRoot, "LICENSE");
	}

	const conflicts = [...Object.keys(files), ...Object.keys(copies)].filter(
		(name) => existsSync(path.join(site, name)),
	);

	const write = () => {
		mkdirSync(site, { recursive: true });
		for (const [name, from] of Object.entries(copies)) {
			cpSync(from, path.join(site, name), { recursive: true });
		}
		for (const [name, text] of Object.entries(files)) {
			mkdirSync(path.dirname(path.join(site, name)), { recursive: true });
			writeFileSync(path.join(site, name), text);
		}
		if (updated) writeFileSync(manifest, updated);

		// One file for everything, with paths that only affect the website.
		const inSite = own === "." ? "" : `${own}/`;
		ignore(project, [
			mode === "package" ? "node_modules/" : `${inSite}node_modules/`,
			`${inSite}dist/`,
			`${inSite}.astro/`,
			`${inSite}.env`,
		]);
	};

	return { site, isExisting, keptScripts, conflicts, write };
}

/**
 * Adds the `celestialdocs` package and its scripts to the text of a
 * `package.json`. Scripts that are there keep their commands.
 *
 * @param {string} text
 * @param {string} version
 * @param {string} own The website's folder.
 */
function addPackage(text, version, own) {
	const manifest = JSON.parse(text);
	/** @type {string[]} */
	const keptScripts = [];

	manifest.scripts ??= {};
	for (const command of ["dev", "build", "preview"]) {
		const name = `docs:${command}`;
		const script = `celestialdocs ${command} ${own}`;
		if ((manifest.scripts[name] ?? script) !== script) keptScripts.push(name);
		manifest.scripts[name] ??= script;
	}

	if (!manifest.dependencies?.celestialdocs) {
		manifest.devDependencies ??= {};
		manifest.devDependencies.celestialdocs ??= version;
	}

	const indent = text.match(/^[\t ]+(?=")/m)?.[0] ?? "\t";
	return {
		text: `${JSON.stringify(manifest, null, indent)}\n`,
		keptScripts,
	};
}

/**
 * Adds paths to the `.gitignore` in a folder, except those that a line there
 * covers. The lines that are there stay as they are.
 *
 * @param {string} folder
 * @param {string[]} paths
 */
function ignore(folder, paths) {
	const file = path.join(folder, ".gitignore");
	const current = existsSync(file) ? readFileSync(file, "utf8") : "";
	const lines = current.split(/\r?\n/).map((line) => line.trim());
	const missing = paths.filter(
		(entry) => !lines.some((line) => covers(line, entry)),
	);
	if (missing.length === 0) return;
	const end = current.includes("\r\n") ? "\r\n" : "\n";
	const gap = current && !current.endsWith("\n") ? end : "";
	writeFileSync(file, `${current}${gap}${missing.join(end)}${end}`);
}

/**
 * Whether a line of a `.gitignore` covers a path. A line without a slash in
 * front of or inside it applies in every folder.
 *
 * @param {string} line
 * @param {string} entry
 */
function covers(line, entry) {
	if (!line || line.startsWith("#") || line.startsWith("!")) return false;
	const pattern = line.replace(/^\*\*\//, "").replace(/\/$/, "");
	const target = entry.replace(/\/$/, "");
	const name = pattern.includes("/") ? target : path.posix.basename(target);
	const expression = pattern
		.replace(/^\//, "")
		.replace(/[.+?^${}()|[\]\\]/g, "\\$&")
		.replace(/\*+/g, "[^/]*");
	return new RegExp(`^${expression}$`).test(name);
}

/**
 * The package manager of a project, or else the one that started this command.
 *
 * @param {string} project
 */
export function packageManager(project) {
	// The link to the repository in an unpublished package only works in pnpm.
	if (!isPublished) return "pnpm";

	const lockfiles = {
		"pnpm-lock.yaml": "pnpm",
		"yarn.lock": "yarn",
		"bun.lock": "bun",
		"bun.lockb": "bun",
		"deno.lock": "deno",
		"package-lock.json": "npm",
	};
	const found = Object.entries(lockfiles).find(([name]) =>
		existsSync(path.join(project, name)),
	);
	if (found) return found[1];

	const agent = process.env.npm_config_user_agent?.split("/")[0] ?? "";
	return ["pnpm", "yarn", "bun", "deno"].includes(agent) ? agent : "npm";
}

/** "my-docs" is "My docs". @param {string} folder */
function title(folder) {
	const words = folder.replace(/[-_.\s]+/g, " ").trim();
	return words ? words[0].toUpperCase() + words.slice(1) : "My project";
}

/** @param {string} folder */
function packageName(folder) {
	return (
		folder
			.toLowerCase()
			.replace(/[^a-z0-9-]+/g, "-")
			.replace(/^-+|-+$/g, "") || "docs"
	);
}

/** @param {string} name */
const readTemplate = (name) => readFileSync(path.join(template, name), "utf8");

/** @param {string} file */
function readJson(file) {
	return JSON.parse(readFileSync(file, "utf8"));
}

/** @param {unknown} value */
const toJson = (value) => `${JSON.stringify(value, null, "\t")}\n`;
