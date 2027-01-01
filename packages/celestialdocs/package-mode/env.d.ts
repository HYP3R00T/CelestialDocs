declare module "virtual:celestialdocs/pages" {
	/** The Markdown files in the project's `pages` folder. */
	const pages: {
		address: string;
		Content: import("astro").MarkdownInstance<object>["Content"];
		frontmatter: import("astro/types").ComponentProps<
			typeof import("../src/layouts/Article.astro").default
		>["frontmatter"];
	}[];
	export default pages;
}
