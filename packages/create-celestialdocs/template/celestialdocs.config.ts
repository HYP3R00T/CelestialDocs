import { defineConfig } from "celestialdocs/config";

export default defineConfig({
	name: "My project",
	description: "Documentation for my project.",
	// The address that your website will have. Search engines and link previews need it.
	// site: "https://docs.example.com",
	nav: [{ label: "Docs", href: "/docs" }],
});
