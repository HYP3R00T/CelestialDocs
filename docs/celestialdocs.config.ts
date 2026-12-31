import { defineConfig } from "celestialdocs/config";
import { sections as v1 } from "./versions/v1/sections.ts";
import { sections as v2 } from "./versions/v2/sections.ts";

const github = "https://github.com/HYP3R00T/CelestialDocs";

export default defineConfig({
	name: "CelestialDocs",
	description:
		"A landing page and documentation website, set up from one config file. Built on Astro.",
	site: "https://celestialdocs.hyperoot.dev",
	logo: "/logo.svg",
	theme: {
		mode: "toggle-menu",
		themes: [
			"celestial",
			"catppuccin",
			"dracula",
			"gruvbox",
			"nord",
			"tokyo-night",
		],
	},
	github,
	stars: true,
	editBase: `${github}/edit/main/docs`,
	nav: [
		{ label: "Docs", href: "/docs" },
		{ label: "Components", href: "/docs/components" },
		{ label: "Configuration", href: "/docs/reference/configuration" },
	],
	menu: [
		{
			title: "Documentation",
			links: [
				{ label: "Quickstart", href: "/docs/quickstart" },
				{ label: "Components", href: "/docs/components" },
				{ label: "Configuration", href: "/docs/reference/configuration" },
			],
		},
		{
			title: "Project",
			links: [
				{ label: "GitHub", href: github, icon: "github" },
				{
					label: "Issues",
					href: `${github}/issues`,
					icon: "text-bullet-list-square",
				},
				{
					label: "License",
					href: `${github}/blob/main/LICENSE`,
					icon: "document-text",
				},
			],
		},
	],
	docs: [
		{
			label: "Docs",
			icon: "book",
			hint: "Guides",
			groups: [
				{
					label: "Getting started",
					pages: ["index", "quickstart", "project-structure"],
				},
				{ folder: "writing" },
				{ label: "Customizing", folder: "customize" },
				"...",
			],
		},
		{
			label: "Components",
			icon: "puzzle-piece",
			hint: "Home page",
			folder: "components",
		},
		{
			label: "Reference",
			icon: "code-block",
			hint: "Options",
			groups: [{ label: "Look up", folder: "reference" }],
		},
		{
			label: "Changelog",
			icon: "clock",
			hint: "What changed",
			groups: ["changelog"],
		},
	],
	versions: [
		{
			label: "Next",
			status: "upcoming",
			folder: "next",
			docs: [{ label: "Docs", icon: "book", hint: "Guides" }],
		},
		{ label: "v3", status: "stable" },
		{
			label: "v2",
			status: "archived",
			folder: "v2",
			branch: "v2-legacy",
			released: "2026-01-28",
			docs: v2,
		},
		{
			label: "v1",
			status: "archived",
			folder: "v1",
			branch: "v1-legacy",
			released: "2024-07-31",
			docs: v1,
		},
	],
	changelog: "/docs/changelog",
	footer: [
		{
			title: "Product",
			links: [
				{ label: "Docs", href: "/docs" },
				{ label: "Quickstart", href: "/docs/quickstart" },
				{ label: "Configuration", href: "/docs/reference/configuration" },
			],
		},
		{
			title: "Project",
			links: [
				{ label: "GitHub", href: github },
				{ label: "Issues", href: `${github}/issues` },
				{ label: "License", href: `${github}/blob/main/LICENSE` },
			],
		},
		{
			title: "Built on",
			links: [{ label: "Astro", href: "https://astro.build" }],
		},
	],
});
