// Runs this folder as an ordinary Astro project.
import { defineConfig } from "astro/config";
import celestialdocs from "./lib/index.js";

export default defineConfig({
	integrations: [celestialdocs()],
});
