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
	/** The landing page. Without it, "/" goes to the documentation. */
	home?: Home;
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

export interface Home {
	hero: Hero;
	sections: HomeSection[];
}

export interface Hero {
	badge?: Link & { tag: string };
	/** One string for each line. */
	title: string[];
	/** Opening words of the text below the title, in a stronger color. */
	lead: string;
	text: string;
	/** Tabs that each show a command for several package managers or systems. */
	commands: {
		label: string;
		icon: IconName;
		variants: { label: string; command: string }[];
		note: string;
		link?: Link;
	}[];
}

export type HomeSection =
	| CardsSection
	| StatsSection
	| DiagramSection
	| TourSection
	| WalkthroughSection
	| FaqSection
	| CtaSection;

interface SectionHeading {
	eyebrow: string;
	title: string;
	text?: string;
}

export interface CardsSection extends SectionHeading {
	type: "cards";
	cards: {
		icon: IconName;
		title: string;
		tag: string;
		text: string;
		visual: CardVisual;
	}[];
}

export type CardVisual =
	| {
			type: "terminal";
			command: string;
			lines: { text: string; detail?: string; depth?: number }[];
	  }
	| {
			type: "flow";
			from: string;
			steps: { name: string; detail: string }[];
			result: string;
	  }
	| {
			type: "table";
			rows: { key: string; value: string }[];
			message: string;
	  }
	| {
			type: "search";
			query: string;
			results: { title: string; detail: string }[];
	  }
	| {
			/** A small documentation page. */
			type: "page";
			sidebar: string[];
			/** Position in `sidebar` of the page that is open. */
			current: number;
			text: string;
			/** Show one half in the light theme and the other in the dark one. */
			bothThemes?: boolean;
	  };

export interface StatsSection extends SectionHeading {
	type: "stats";
	stats: { value: string; unit?: string; label: string; detail: string }[];
	note?: string;
}

export interface DiagramSection extends SectionHeading {
	type: "diagram";
	paragraphs: string[];
	/** Closing paragraph, in a stronger color. */
	conclusion: string;
	hub: { label: string; detail: string };
	nodes: { label: string; detail: string }[];
}

/** Chapters that scroll past a picture, which changes with them. */
export interface TourSection extends SectionHeading {
	type: "tour";
	chapters: { name: string; title: string; text: string; visual: CardVisual }[];
}

export interface WalkthroughSection extends SectionHeading {
	type: "walkthrough";
	caption: string;
	file: string;
	language: "mdx" | "ts";
	code: string;
	/** `lines` is the first and last line of `code` to highlight. */
	steps: { title: string; text: string; lines: [number, number] }[];
}

export interface FaqSection extends SectionHeading {
	type: "faq";
	questions: { question: string; answer: string }[];
}

export interface CtaSection {
	type: "cta";
	title: string;
	text: string;
	primary: Link;
	secondary?: Link;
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
