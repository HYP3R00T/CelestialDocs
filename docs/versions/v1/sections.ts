import type { DocsSection } from "celestialdocs/config";

/** The sections of v1, kept with its pages so that the sidebar stays as it was. */
export const sections: DocsSection[] = [
	{
		label: "Docs",
		icon: "book",
		hint: "Guides",
		groups: [
			{ label: "Start here", pages: ["index"] },
			{
				label: "Guides",
				pages: [
					"guides/index",
					"guides/pages",
					"guides/table-of-contents",
					"guides/sidebar-navigation",
					"guides/authoring-content-in-md",
					"guides/authoring-content-in-mdx",
					"guides/breadcrumbs",
					"guides/site-search",
				],
			},
			{
				label: "Components",
				pages: [
					"custom-components/index",
					"custom-components/callout",
					"custom-components/card",
				],
			},
			{ label: "Resources", pages: ["resources/deployment"] },
		],
	},
	{
		label: "Reference",
		icon: "code-block",
		hint: "Options",
		groups: [
			{
				label: "Look up",
				pages: ["reference/configuration-ref", "reference/frontmatter-ref"],
			},
		],
	},
];
