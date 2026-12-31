import type { DocsSection } from "celestialdocs/config";

export const sections: DocsSection[] = [
	{
		label: "Docs",
		icon: "book",
		hint: "Learn Acme",
		groups: [
			{ label: "Getting started", pages: ["index", "install"] },
			{ label: "Using Acme", pages: ["teams"] },
		],
	},
	{
		label: "Tutorials",
		icon: "tutorial",
		hint: "Build something",
		groups: [{ label: "First steps", pages: ["tutorials/first-project"] }],
	},
	{
		label: "Reference",
		icon: "code",
		hint: "Look it up",
		groups: [{ label: "Commands", pages: ["reference/cli"] }],
	},
	{
		label: "Changelog",
		icon: "clock",
		hint: "What changed",
		groups: [{ label: "Versions", pages: ["changelog"] }],
	},
];
