declare module "virtual:celestialdocs/config" {
	const config: import("../lib/types.ts").ResolvedConfig;
	export default config;
}

declare module "virtual:celestialdocs/pages" {
	/** The Markdown files in the project's `pages` folder. */
	const pages: {
		address: string;
		Content: import("astro").MarkdownInstance<object>["Content"];
		frontmatter: {
			title?: string;
			description?: string;
			/** Keep the page out of search engines. */
			hidden?: boolean;
			/** Leave out the title and the narrow column, for a page made of blocks. */
			landing?: boolean;
		};
	}[];
	export default pages;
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
		load: () => Promise<{
			default: import("astro/runtime/server/index.js").AstroComponentFactory;
		}>;
	}[];
	export default previews;
}
