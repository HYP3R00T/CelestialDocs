// Copies the website from `packages/celestialdocs` into this package while it
// is packed, so that source mode works without the repository.
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sourceEntries } from "../lib/create.js";

const here = (/** @type {string} */ path) =>
	fileURLToPath(new URL(path, import.meta.url));

rmSync(here("../source"), { recursive: true, force: true });

if (!process.argv.includes("--clean")) {
	for (const entry of [...sourceEntries, "package.json"]) {
		cpSync(here(`../../celestialdocs/${entry}`), here(`../source/${entry}`), {
			recursive: true,
		});
	}
}
