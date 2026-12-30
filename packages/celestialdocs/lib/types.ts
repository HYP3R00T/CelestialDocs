import type { AstroIntegration } from "astro";

export type IconName =
	| "book"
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
	| "terminal";

export interface Link {
	label: string;
	href: string;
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
	/** Address that a page's file path is added to for its "Edit" link. */
	editBase?: string;
	/** Folder that holds `docs/`. Defaults to "content". */
	contentDir?: string;
	/** Accent color for each theme, as any CSS color. */
	accent?: { light: string; dark: string };
	/** Links in the header. */
	nav?: Link[];
	/** The documentation sections, each with its own sidebar. */
	docs?: DocsSection[];
	/** Columns of links in the footer. */
	footer?: { title: string; links: Link[] }[];
	/** The landing page. Without it, "/" goes to the documentation. */
	home?: Home;
}

export interface DocsSection {
	label: string;
	icon: IconName;
	/** Sidebar groups. `pages` are file paths in `content/docs`, without the extension. */
	groups: { label: string; pages: string[] }[];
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

export type ResolvedConfig = CelestialConfig &
	Required<
		Pick<
			CelestialConfig,
			"description" | "contentDir" | "nav" | "docs" | "footer"
		>
	>;

export declare function defineConfig(config: CelestialConfig): CelestialConfig;
declare const celestialdocs: () => AstroIntegration;
export default celestialdocs;
