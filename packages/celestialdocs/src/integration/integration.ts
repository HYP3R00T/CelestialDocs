import type { AstroIntegration } from "astro";

export type * from "./types.ts";
export { defineConfig } from "./types.ts";

declare const celestialdocs: () => AstroIntegration;
export default celestialdocs;
