#!/usr/bin/env node
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const usage = `Usage: celestialdocs <dev|build|preview> [folder] [options]
       celestialdocs init [folder] [--mode package|source]

The folder is the one with celestialdocs.config.ts. The default is the current
folder.

Options:
  --port <number>   Port for dev and preview (default: 4321)
  --host            Listen on all network addresses
  --help            Show this message`;

if (process.argv[2] === "init") {
	const { run } = await import("create-celestialdocs");
	await run(process.argv.slice(3), "celestialdocs init");
	process.exit();
}

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		port: { type: "string" },
		host: { type: "boolean", default: false },
		help: { type: "boolean", default: false },
	},
});

const [command, root = process.cwd()] = positionals;

if (values.help || !["dev", "build", "preview"].includes(command ?? "")) {
	console.log(usage);
	process.exit(values.help ? 0 : 1);
}

// Config files import "celestialdocs/config". When this command is installed on
// its own, the project may not have the package, so give it the one next to this file.
registerHooks({
	resolve(specifier, context, nextResolve) {
		try {
			return nextResolve(specifier, context);
		} catch (error) {
			if (specifier !== "celestialdocs/config") throw error;
			const url = new URL(
				"../src/integration/define-config.js",
				import.meta.url,
			).href;
			return { url, shortCircuit: true };
		}
	},
});

process.env.NODE_ENV ??= command === "dev" ? "development" : "production";

const astro = await import("astro");
const { default: packageMode } = await import("../package-mode/index.js");

// Astro keeps its caches in node_modules, which a project may not have.
const cache = path.resolve(root, ".astro/cache");

/** @type {import("astro").AstroInlineConfig} */
const config = {
	configFile: false,
	root,
	srcDir: fileURLToPath(new URL("../package-mode", import.meta.url)),
	cacheDir: cache,
	vite: {
		cacheDir: path.join(cache, "vite"),
		// Don't pick up the PostCSS config of a project around the website.
		css: { postcss: {} },
	},
	integrations: [packageMode()],
	server: {
		host: values.host,
		...(values.port ? { port: Number(values.port) } : {}),
	},
};

if (command === "dev") await astro.dev(config);
if (command === "build") await astro.build(config);
if (command === "preview") await astro.preview(config);
