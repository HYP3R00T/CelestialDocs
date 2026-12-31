import { defineConfig } from "celestialdocs/config";
import { sections } from "./content/sections.ts";
import { sections as earlierSections } from "./content/versions/v1.9/sections.ts";

// An invented product, to try sections and versions with.
export default defineConfig({
	name: "Acme Example",
	description: "An invented product that shows sections and versions.",
	site: "https://example.com",
	nav: [{ label: "Docs", href: "/docs" }],
	docs: sections,
	changelog: "/docs/changelog",
	versions: [
		{ label: "v2.1", status: "upcoming", folder: "next" },
		{ label: "v2.0", status: "stable", released: "2026-12-11" },
		{ label: "v1.9", released: "2026-11-20", docs: earlierSections },
		{ label: "v1.8", released: "2026-11-03", docs: earlierSections },
		{ label: "v1.7", released: "2026-09-15", docs: earlierSections },
	],
});
