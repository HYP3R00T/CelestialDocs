// Used when this folder is run as an ordinary Astro project: type checking
// here, and later the source mode that copies this code into a project.
import { defineConfig } from "astro/config";
import celestialdocs from "./lib/index.js";

export default defineConfig({
	integrations: [celestialdocs()],
});
