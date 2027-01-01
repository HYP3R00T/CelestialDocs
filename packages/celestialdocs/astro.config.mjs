import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import celestialdocs, { sitemapOptions } from "./src/integration/index.js";

// The name, the menus and the colors are in `celestialdocs.config.ts`.
export default defineConfig({
	integrations: [celestialdocs(), mdx(), sitemap(sitemapOptions)],
	vite: {
		plugins: [tailwindcss()],
	},
});
