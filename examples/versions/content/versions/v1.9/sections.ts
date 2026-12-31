import type { DocsSection } from "celestialdocs/config";

export const sections: DocsSection[] = [
	{
		label: "Docs",
		icon: "book",
		groups: [{ label: "Getting started", pages: ["index", "install"] }],
	},
	{
		label: "Reference",
		icon: "code",
		groups: [{ label: "Commands", pages: ["reference/cli"] }],
	},
];
