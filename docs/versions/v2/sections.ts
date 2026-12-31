import type { DocsSection } from "celestialdocs/config";

/** The sections of v2, kept with its pages so that the sidebar stays as it was. */
export const sections: DocsSection[] = [
	{
		label: "Docs",
		icon: "book",
		hint: "Guides",
		groups: [
			{ label: "Overview", pages: ["index", "why-celestialdocs"] },
			{
				label: "Getting started",
				pages: [
					"getting-started/setup",
					"getting-started/first-collection",
					"getting-started/first-page",
				],
			},
			{
				label: "Markdown and MDX",
				pages: [
					"content/markdown/markdown-basics",
					"content/markdown/working-with-images",
					"content/markdown/mdx-introduction",
					"content/markdown/components-in-mdx",
				],
			},
			{
				label: "Frontmatter",
				pages: [
					"content/frontmatter/overview",
					"content/frontmatter/required-fields",
					"content/frontmatter/optional-fields",
					"content/frontmatter/navigation-overrides",
				],
			},
		],
	},
	{
		label: "Navigation",
		icon: "layer-diagonal",
		hint: "Sidebar and tabs",
		groups: [
			{
				label: "Core concepts",
				pages: [
					"navigation-system/core-concepts/entries",
					"navigation-system/core-concepts/groups",
					"navigation-system/core-concepts/nested-groups",
					"navigation-system/core-concepts/tabs",
				],
			},
			{
				label: "Hierarchy",
				pages: [
					"navigation-system/hierarchy/three-tier-overview",
					"navigation-system/hierarchy/visual-guide",
					"navigation-system/hierarchy/real-world-examples",
				],
			},
			{
				label: "Auto-generation",
				pages: [
					"generation-strategies/auto-generation/how-it-works",
					"generation-strategies/auto-generation/when-to-use",
					"generation-strategies/auto-generation/examples",
				],
			},
			{
				label: "Manual creation",
				pages: [
					"generation-strategies/manual-creation/explicit-control",
					"generation-strategies/manual-creation/ordering-content",
					"generation-strategies/manual-creation/use-cases",
				],
			},
			{
				label: "Hybrid approach",
				pages: [
					"generation-strategies/hybrid-approach/best-of-both",
					"generation-strategies/hybrid-approach/pin-and-expand",
					"generation-strategies/hybrid-approach/real-world-patterns",
				],
			},
		],
	},
	{
		label: "Configuration",
		icon: "settings",
		hint: "Options",
		groups: [
			{
				label: "Basics",
				pages: [
					"configuration/basics/overview",
					"configuration/basics/content-systems",
					"configuration/basics/sidebar-structure",
				],
			},
			{
				label: "Nested groups",
				pages: [
					"configuration/advanced/nested-setup/single-level",
					"configuration/advanced/nested-setup/multi-level",
					"configuration/advanced/nested-setup/best-practices",
				],
			},
			{
				label: "Tabs",
				pages: [
					"configuration/advanced/tab-management/creating-tabs",
					"configuration/advanced/tab-management/grouping-tabs",
					"configuration/advanced/tab-management/organization-patterns",
				],
			},
		],
	},
	{
		label: "Advanced",
		icon: "rocket",
		hint: "Go further",
		groups: [
			{
				label: "Multiple collections",
				pages: [
					"advanced-topics/multiple-collections/setup",
					"advanced-topics/multiple-collections/independent-navigation",
					"advanced-topics/multiple-collections/use-cases",
				],
			},
			{
				label: "Why use it",
				pages: [
					"advanced-topics/selling-points/hybrid-flexibility",
					"advanced-topics/selling-points/hierarchical-power",
					"advanced-topics/selling-points/type-safety",
					"advanced-topics/selling-points/developer-experience",
				],
			},
		],
	},
];
