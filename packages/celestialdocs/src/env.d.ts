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
