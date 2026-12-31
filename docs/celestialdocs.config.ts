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
			icon: "puzzle-piece",
			hint: "Home page",
			groups: [
				"components/index",
				{
					label: "Basics",
					pages: [
						"components/basics/layout",
						"components/basics/text",
						"components/basics/button",
						"components/basics/badge",
						"components/basics/icon",
						"components/basics/picture",
						"components/basics/background",
						"components/basics/commands",
						"components/basics/features",
						"components/basics/numbers",
						"components/basics/questions",
						"components/basics/walkthrough",
						"components/basics/tour",
						"components/basics/diagram",
						"components/basics/colors",
					],
				},
				{
					label: "Presets",
					pages: [
						"components/presets/hero",
						"components/presets/features",
						"components/presets/stats",
						"components/presets/walkthrough",
						"components/presets/tour",
						"components/presets/diagram",
						"components/presets/faq",
						"components/presets/cta",
					],
				},
			],
		},
		{
			label: "Reference",
			icon: "code-block",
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
			groups: ["changelog"],
		},
	],
	versions: [
		{
			label: "Next",
			status: "upcoming",
			folder: "next",
			docs: [
				{ label: "Docs", icon: "book", hint: "Guides", groups: ["index"] },
			],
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
