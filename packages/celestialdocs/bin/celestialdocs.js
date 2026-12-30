#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const usage = `Usage: celestialdocs <dev|build|preview> [options]

Options:
  --root <folder>   Folder with celestialdocs.config.ts (default: current folder)
  --port <number>   Port for dev and preview (default: 4321)
  --host            Listen on all network addresses
  --help            Show this message`;

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		root: { type: "string", default: process.cwd() },
		port: { type: "string" },
		host: { type: "boolean", default: false },
		help: { type: "boolean", default: false },
	},
});

const command = positionals[0];

if (values.help || !["dev", "build", "preview"].includes(command ?? "")) {
	console.log(usage);
	process.exit(values.help ? 0 : 1);
}

process.env.NODE_ENV ??= command === "dev" ? "development" : "production";

const astro = await import("astro");
const { default: celestialdocs } = await import("../lib/index.js");

/** @type {import("astro").AstroInlineConfig} */
const config = {
	configFile: false,
	root: values.root,
	srcDir: fileURLToPath(new URL("../src", import.meta.url)),
	integrations: [celestialdocs()],
	server: {
		host: values.host,
		...(values.port ? { port: Number(values.port) } : {}),
	},
};

if (command === "dev") await astro.dev(config);
if (command === "build") await astro.build(config);
if (command === "preview") await astro.preview(config);
