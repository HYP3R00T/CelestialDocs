import { defineConfig } from "celestialdocs/config";
import { home } from "./content/home.ts";

const github = "https://github.com/HYP3R00T/CelestialDocs";

export default defineConfig({
	name: "CelestialDocs",
	description:
		"A landing page and documentation website, set up from one config file. Built on Astro.",
	site: "https://celestialdocs.hyperoot.dev",
	logo: "/logo.svg",
	github,
	editBase: `${github}/edit/main/content/docs`,
	nav: [
		{ label: "Docs", href: "/docs" },
		{ label: "Components", href: "/docs/writing/components" },
		{ label: "Configuration", href: "/docs/reference/configuration" },
	],
	docs: [
		{
			label: "Docs",
			icon: "book",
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
					pages: ["customize/landing-page", "customize/theme"],
				},
			],
		},
		{
			label: "Reference",
			icon: "code",
			groups: [
				{
					label: "Look up",
					pages: ["reference/configuration", "reference/cli"],
				},
			],
		},
	],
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
	home,
});
