import { defineConfig } from "celestialdocs/config";

export default defineConfig({
	name: "My project",
	description: "Documentation for my project.",
	nav: [{ label: "Docs", href: "/docs" }],
	docs: [
		{
			label: "Docs",
			icon: "book",
			groups: ["index", { label: "Guides", pages: ["guides/writing"] }],
		},
	],
});
