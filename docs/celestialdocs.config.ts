import { defineConfig } from "celestialdocs/config";
import { sections as v1 } from "./versions/v1/sections.ts";
import { sections as v2 } from "./versions/v2/sections.ts";

export default defineConfig({
	name: "CelestialDocs",
	description:
		"An open source documentation tool built on Astro. Get a home page and a docs website from one config file and a folder of Markdown.",
	site: "https://celestialdocs.hyperoot.dev",
	logo: "/logo.svg",
	theme: {
		mode: "toggle-menu",
		accent: "blue",
		themes: [
			"celestial",
			"catppuccin",
			"dracula",
			"everforest",
			"gruvbox",
			"nord",
			"tokyo-night",
		],
	},
	github: "https://github.com/HYP3R00T/CelestialDocs",
	stars: true,
	editBase: "https://github.com/HYP3R00T/CelestialDocs/edit/main/docs",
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
				{
					label: "GitHub",
					href: "https://github.com/HYP3R00T/CelestialDocs",
					icon: "github",
				},
				{
					label: "Issues",
					href: "https://github.com/HYP3R00T/CelestialDocs/issues",
					icon: "text-bullet-list-square",
				},
				{
					label: "License",
					href: "https://github.com/HYP3R00T/CelestialDocs/blob/main/LICENSE",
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
				"index",
				{
					label: "Start here",
					pages: [
						"quickstart",
						"start/package-mode",
						"start/source-mode",
						"start/both-modes",
						"project-structure",
					],
				},
				{ label: "Write", folder: "writing" },
				{ label: "Organize", folder: "organize" },
				{ label: "Design", folder: "customize" },
				{ label: "Publish and maintain", folder: "going-further" },
				"...",
			],
		},
		{
			label: "Components",
			icon: "puzzle-piece",
			hint: "Ready to use",
			groups: [
				"components/index",
				{ label: "For docs pages", folder: "components/docs-pages" },
				{ label: "Home page: presets", folder: "components/presets" },
				{ label: "Home page: basics", folder: "components/basics" },
			],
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
	redirects: {
		"/docs/writing/components": "/docs/components",
		// The addresses that v2 had, before v3 took over /docs.
		"/docs/introduction": "/docs",
		"/docs/why-celestialdocs": "/docs",
		"/docs/getting-started/setup": "/docs/quickstart",
		"/docs/getting-started/first-page": "/docs/writing/pages",
		"/docs/content/frontmatter/overview": "/docs/reference/page-options",
		"/docs/content/frontmatter/required-fields": "/docs/reference/page-options",
		"/docs/content/frontmatter/optional-fields": "/docs/reference/page-options",
		"/docs/content/frontmatter/navigation-overrides": "/docs/organize/sidebar",
		"/docs/content/markdown/markdown-basics": "/docs/writing/markdown",
		"/docs/content/markdown/working-with-images": "/docs/writing/markdown",
		"/docs/content/markdown/mdx-introduction": "/docs/writing/markdown-and-mdx",
		"/docs/content/markdown/components-in-mdx": "/docs/components",
		"/docs/configuration/basics/overview": "/docs/reference/configuration",
		"/docs/configuration/basics/sidebar-structure": "/docs/organize/sidebar",
		"/docs/*": "/docs/v2/*",
	},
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
				{ label: "GitHub", href: "https://github.com/HYP3R00T/CelestialDocs" },
				{
					label: "Issues",
					href: "https://github.com/HYP3R00T/CelestialDocs/issues",
				},
				{
					label: "License",
					href: "https://github.com/HYP3R00T/CelestialDocs/blob/main/LICENSE",
				},
			],
		},
		{
			title: "Built on",
			links: [{ label: "Astro", href: "https://astro.build" }],
		},
	],
});
