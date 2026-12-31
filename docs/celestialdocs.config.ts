import { defineConfig } from "celestialdocs/config";
import { sections as v1 } from "./content/versions/v1/sections.ts";
import { sections as v2 } from "./content/versions/v2/sections.ts";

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
	editBase: `${github}/edit/main/docs/content`,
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
				{ label: "Issues", href: `${github}/issues`, icon: "list" },
				{ label: "License", href: `${github}/blob/main/LICENSE`, icon: "file" },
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
				{
					label: "Writing",
					pages: ["writing/pages", "writing/markdown", "writing/components"],
				},
				{
					label: "Customizing",
					pages: [
						"customize/landing-page",
						"customize/theme",
						"customize/versions",
					],
				},
			],
		},
		{
			label: "Components",
			icon: "components",
			hint: "Home page",
			groups: [
				{
					label: "Blocks",
					pages: [
						"components/index",
						"components/hero",
						"components/features",
						"components/stats",
						"components/walkthrough",
						"components/tour",
						"components/diagram",
						"components/faq",
						"components/cta",
					],
				},
				{
					label: "Parts",
					pages: ["components/pictures", "components/custom"],
				},
			],
		},
		{
			label: "Reference",
			icon: "code",
			hint: "Options",
			groups: [
				{
					label: "Look up",
					pages: ["reference/configuration", "reference/cli"],
				},
			],
		},
		{
			label: "Changelog",
			icon: "clock",
			hint: "What changed",
			groups: [{ label: "Versions", pages: ["changelog"] }],
		},
	],
	versions: [
		{ label: "Next", status: "upcoming", folder: "next" },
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
