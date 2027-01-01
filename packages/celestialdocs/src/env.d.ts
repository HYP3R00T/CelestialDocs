declare module "virtual:celestialdocs/config" {
	const config: import("./integration/types.ts").ResolvedConfig;
	export default config;
}

declare module "virtual:celestialdocs/icons" {
	/** Where the icons are on this computer. */
	const files: { fluent: string; own: string };
	export default files;
}

interface Window {
	/** Shows a choice or a theme by its id, and remembers it. See layouts/Base.astro. */
	setTheme(change: {
		choice?: "system" | "light" | "dark";
		theme?: string;
	}): void;
	/** The id of the theme that the reader has for light or for dark. */
	pickedTheme(side: "light" | "dark"): string | undefined;
}

declare module "virtual:celestialdocs/previews" {
	/** The code blocks marked "preview". */
	const previews: {
		id: string;
		title: string;
		small: boolean;
		load: () => Promise<{
			default: import("astro/runtime/server/index.js").AstroComponentFactory;
		}>;
	}[];
	export default previews;
}
