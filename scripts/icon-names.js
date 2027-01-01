// Writes the names of all Fluent icons for the editor. Run it after updating
// @iconify-json/fluent: node scripts/icon-names.js
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { loadIcons } from "../packages/celestialdocs/src/integration/icons.js";

const website = new URL("../packages/celestialdocs/", import.meta.url);
const icons = loadIcons(
	createRequire(new URL("src/integration/", website)).resolve(
		"@iconify-json/fluent/icons.json",
	),
);
const names = [...icons.keys()].sort();
writeFileSync(
	fileURLToPath(new URL("src/integration/icon-names.d.ts", website)),
	`// Made by scripts/icon-names.js.\nexport type FluentIcon =\n${names.map((name) => `\t| "${name}"`).join("\n")};\n`,
);
console.log(`${names.length} names`);
