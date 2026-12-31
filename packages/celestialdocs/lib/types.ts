import type { AstroIntegration } from "astro";

export type IconName =
	| "book"
	| "clock"
	| "code"
	| "components"
	| "file"
	| "folder"
	| "github"
	| "home"
	| "layers"
	| "layout"
	| "list"
	| "package"
	| "palette"
	| "pen"
	| "play"
	| "rocket"
	| "search"
	| "server"
	| "settings"
	| "terminal"
	| "tutorial";

export interface Link {
	label: string;
	href: string;
}

export interface MenuLink extends Link {
	/** Defaults to the icon of the documentation page that it leads to. */
	icon?: IconName;
	/** Short text at the right, such as a count. */
	detail?: string;
}

export interface CelestialConfig {
	/** Name of the website, shown in the header and in page titles. */
	name: string;
	/** Default description for search engines and link previews. */
	description?: string;
	/** Public address, such as "https://docs.example.com". Enables the sitemap. */
	site?: string;
	/** Single-color SVG in `public/`, such as "/logo.svg". It follows the text color. */
	logo?: string;
	/** Address of the GitHub repository, linked from the header. */
	github?: string;
	/** Address of the `content` folder on GitHub, for the "Edit" link of each page. */
	editBase?: string;
	/** Folder that holds `docs/`. Defaults to "content". */
	contentDir?: string;
	/** Accent color for each theme, as any CSS color. */
	accent?: { light: string; dark: string };
	/** Links in the header. */
	nav?: MenuLink[];
	/** Groups of links in the phone menu of the landing page. Defaults to `nav` and the repository. */
	menu?: { title: string; links: MenuLink[] }[];
	/** The documentation sections, each with its own sidebar. */
	docs?: DocsSection[];
	/**
	 * Versions of the documentation, newest first, for the picker in the sidebar.
	 * Leave it out for documentation without versions.
	 */
	versions?: DocsVersion[];
	/** Address of the page that lists what changed, linked from the version picker. */
	changelog?: string;
	/** Columns of links in the footer. */
	footer?: { title: string; links: Link[] }[];
}

export interface DocsSection {
	label: string;
	icon: IconName;
	/** A few words at the right of the label, such as "Learn the basics". */
	hint?: string;
	/** Sidebar groups. `pages` are file paths in `content/docs`, without the extension. */
	groups: { label: string; pages: string[] }[];
}

export interface DocsVersion {
	/** The version as readers know it, such as "v1.4". */
	label: string;
	/**
	 * One version is "stable": the one in `content/docs`, at `/docs`. "upcoming"
	 * is for a version that isn't released, and "archived" for one that is no
	 * longer maintained. Leave it out for earlier versions that still are.
	 */
	status?: "stable" | "upcoming" | "archived";
	/** Branch in the `github` repository with this version's code, linked from an archived version. */
	branch?: string;
	/** Folder in `content/versions`, and the name in the address. Defaults to `label`. */
	folder?: string;
	/** Release date, such as "2026-12-31". Earlier versions are grouped by month. */
	released?: string;
	/**
	 * The sections of this version. Defaults to those of the stable version,
	 * without the pages that this version doesn't have.
	 */
	docs?: DocsSection[];
}

export type ResolvedConfig = Omit<CelestialConfig, "versions"> &
	Required<
		Pick<
			CelestialConfig,
			"description" | "contentDir" | "nav" | "docs" | "footer"
		>
	> & { versions: (DocsVersion & { folder: string })[] };

export declare function defineConfig(config: CelestialConfig): CelestialConfig;
declare const celestialdocs: () => AstroIntegration;
export default celestialdocs;
