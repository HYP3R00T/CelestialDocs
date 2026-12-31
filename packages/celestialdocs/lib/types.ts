// This file imports no packages: a project that checks its config file would then check
// the types of those packages too.

/**
 * Any Fluent icon, such as "rocket", or "rocket-regular" for its outline. All
 * of them are at https://icon-sets.iconify.design/fluent.
 */
export type IconName = import("./icon-names.js").FluentIcon | "github";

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

/** Included themes with a light side. */
type LightTheme =
	| "celestial"
	| "celestial-light"
	| "catppuccin"
	| "catppuccin-latte"
	| "everforest"
	| "everforest-light"
	| "gruvbox"
	| "gruvbox-light";

/** Included themes with a dark side. */
type DarkTheme =
	| "celestial"
	| "celestial-dark"
	| "catppuccin"
	| "catppuccin-mocha"
	| "dracula"
	| "everforest"
	| "everforest-dark"
	| "gruvbox"
	| "gruvbox-dark"
	| "nord"
	| "tokyo-night";

/** Themes that need only their name. "celestial" is the usual look. */
export type IncludedTheme = LightTheme | DarkTheme;

export type Scheme = "light" | "dark";

export type ThemeSettings = (ThemeToggle | ThemeList) & {
	/**
	 * The accent color of every theme. A name, such as "purple", uses the purple
	 * of each theme. Without it, each theme has its own accent.
	 */
	accent?: Accent;
};

/** One of the theme's own colors by name, or any CSS color. */
export type Accent =
	"red" | "orange" | "yellow" | "green" | "blue" | "purple" | (string & {});

/** A button that goes from the system setting to light, and then to dark. */
export interface ThemeToggle {
	mode?: "toggle";
	/** The light theme: the name of an included one, or your own colors. */
	light?: LightTheme | ThemeColors;
	/** The dark theme: the name of an included one, or your own colors. */
	dark?: DarkTheme | ThemeColors;
}

/** A menu with the names of themes. */
export interface ThemeList {
	/**
	 * "menu" lists every theme by name, light and dark together. "toggle-menu"
	 * adds system, light and dark, and remembers one theme for each side.
	 */
	mode: "menu" | "toggle-menu";
	/** The themes in the menu: names of included ones, and your own. */
	themes: (IncludedTheme | Theme)[];
	/** The name of the theme that people see until they choose. Without it, the first one. */
	default?: IncludedTheme | (string & {});
}

/** Your own theme for a menu, with colors for light, for dark or for both. */
export type Theme = {
	/** The name in the menu. */
	name: string;
} & (
	| { light: ThemeSide; dark?: ThemeSide }
	| { light?: ThemeSide; dark: ThemeSide }
);

export interface ThemeSide extends ThemeColors {
	/** Its own name in "menu" mode, in place of the theme's name with "Light" or "Dark". */
	name?: string;
}

/** Any CSS colors, such as "#0f7a55". What you leave out follows from the others. */
export interface ThemeColors {
	/** Links, code in the middle of text, the main button and small details. */
	accent?: Accent;
	/** The page. */
	background?: string;
	/** Cards, menus and other panels. */
	surface?: string;
	/** Titles and text. */
	text?: string;
	/** Less important text. */
	muted?: string;
	/** Lines and frames. */
	border?: string;
	/** What is wrong, and icons. */
	red?: string;
	/** Icons. */
	orange?: string;
	/** Warnings, and icons. */
	yellow?: string;
	/** Tips, what is stable or done, and icons. */
	green?: string;
	/** Notes, what is coming next, and icons. */
	blue?: string;
	/** Icons, and part of the moon. */
	purple?: string;
	/**
	 * The Shiki theme for code blocks, such as "night-owl". See
	 * https://shiki.style/themes. The default is "github-light" or "vesper".
	 */
	code?: CodeTheme;
}

/** The names of the themes in Shiki. A test keeps this list complete. */
export type CodeTheme =
	| "andromeeda"
	| "aurora-x"
	| "ayu-dark"
	| "ayu-light"
	| "ayu-mirage"
	| "catppuccin-frappe"
	| "catppuccin-latte"
	| "catppuccin-macchiato"
	| "catppuccin-mocha"
	| "dark-plus"
	| "dracula"
	| "dracula-soft"
	| "everforest-dark"
	| "everforest-light"
	| "github-dark"
	| "github-dark-default"
	| "github-dark-dimmed"
	| "github-dark-high-contrast"
	| "github-light"
	| "github-light-default"
	| "github-light-high-contrast"
	| "gruvbox-dark-hard"
	| "gruvbox-dark-medium"
	| "gruvbox-dark-soft"
	| "gruvbox-light-hard"
	| "gruvbox-light-medium"
	| "gruvbox-light-soft"
	| "horizon"
	| "horizon-bright"
	| "houston"
	| "kanagawa-dragon"
	| "kanagawa-lotus"
	| "kanagawa-wave"
	| "laserwave"
	| "light-plus"
	| "material-theme"
	| "material-theme-darker"
	| "material-theme-lighter"
	| "material-theme-ocean"
	| "material-theme-palenight"
	| "min-dark"
	| "min-light"
	| "monokai"
	| "night-owl"
	| "night-owl-light"
	| "nord"
	| "one-dark-pro"
	| "one-light"
	| "plastic"
	| "poimandres"
	| "red"
	| "rose-pine"
	| "rose-pine-dawn"
	| "rose-pine-moon"
	| "slack-dark"
	| "slack-ochin"
	| "snazzy-light"
	| "solarized-dark"
	| "solarized-light"
	| "synthwave-84"
	| "tokyo-night"
	| "vesper"
	| "vitesse-black"
	| "vitesse-dark"
	| "vitesse-light";

export interface CelestialConfig {
	/** Name of the website, shown in the header and in page titles. */
	name: string;
	/** Default description for search engines and link previews. */
	description?: string;
	/**
	 * Public address, such as "https://docs.example.com". Search engines, link
	 * previews and AI tools need it.
	 */
	site?: string;
	/** The language of your text, such as "en" or "pt-BR". Defaults to "en". */
	language?: string;
	/**
	 * The picture in link previews, for pages without one of their own: a file in
	 * `public`, such as "/images/card.png". Without it, each page gets a picture
	 * with its title. `false` leaves pictures out.
	 */
	image?: string | false;
	/**
	 * New addresses of pages that moved, by the old ones. "/docs/old/*" stands
	 * for every page of a folder.
	 */
	redirects?: Record<string, string>;
	/** What you ask of AI companies. They decide whether they follow it. */
	ai?: AiSettings;
	/** Single-color SVG in `public/`, such as "/logo.svg". It follows the text color. */
	logo?: string;
	/** Address of the GitHub repository, linked from the header. */
	github?: string;
	/**
	 * Show the stars of the `github` repository beside its link. The browsers of
	 * readers then ask GitHub for the number, at most every few hours. Defaults to false.
	 */
	stars?: boolean;
	/** Address of the folder with this file on GitHub, for the "Edit" link of each page. */
	editBase?: string;
	/** Folder with the pages. Defaults to "content". */
	contentDir?: string;
	/** The colors, and how readers change them: with a button or with a menu. */
	theme?: ThemeSettings;
	/** Links in the header. */
	nav?: MenuLink[];
	/** Groups of links in the phone menu of the landing page. Defaults to `nav` and the repository. */
	menu?: { title: string; links: MenuLink[] }[];
	/**
	 * The documentation sections, each with its own sidebar. Without it, there is
	 * one section with everything in `content`.
	 */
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

export interface AiSettings {
	/**
	 * `false` asks AI companies not to train models with the website, and `true`
	 * says that they may. Without it, the website says nothing about this.
	 */
	training?: boolean;
	/**
	 * `false` asks AI assistants not to read the website for their answers, and
	 * leaves out `llms.txt`. Defaults to true.
	 */
	answers?: boolean;
}

export interface DocsSection {
	label: string;
	icon: IconName;
	/** A few words at the right of the label, such as "Learn the basics". */
	hint?: string;
	/** The folder in `content` that this section is about, such as "components". */
	folder?: string;
	/**
	 * The sidebar, from top to bottom: groups of pages, and single pages that need
	 * no group. A page is its file path in `content`, without the extension.
	 * "..." stands for every page that no section mentions. Without `groups`, the
	 * folders decide.
	 */
	groups?: (string | SidebarGroup | SidebarFolder)[];
}

/** A group with the pages that you list. */
export interface SidebarGroup {
	label: string;
	pages: string[];
}

/** A group with the pages of a folder. Folders in it become groups below it. */
export interface SidebarFolder {
	/** Defaults to the name of the folder. */
	label?: string;
	/** The folder in `content`, such as "guides". */
	folder: string;
	/** Pages in the folder that come first, such as "install". */
	first?: string[];
}

export interface DocsVersion {
	/** The version as readers know it, such as "v1.4". */
	label: string;
	/**
	 * One version is "stable": the one in `content`, at `/docs`. "upcoming"
	 * is for a version that isn't released, and "archived" for one that is no
	 * longer maintained. Leave it out for earlier versions that still are.
	 */
	status?: "stable" | "upcoming" | "archived";
	/** Branch in the `github` repository with this version's code, linked from an archived version. */
	branch?: string;
	/** Folder in `versions`, and the name in the address. Defaults to `label`. */
	folder?: string;
	/** Release date, such as "2026-12-31". Earlier versions are grouped by month. */
	released?: string;
	/**
	 * Keep the version out of search engines. Defaults to true for "upcoming" and
	 * "archived" versions.
	 */
	hidden?: boolean;
	/**
	 * The sections of this version. Defaults to those of the stable version,
	 * without the pages that this version doesn't have.
	 */
	docs?: DocsSection[];
}

export type ResolvedConfig = Omit<CelestialConfig, "versions" | "theme"> &
	Required<
		Pick<
			CelestialConfig,
			| "description"
			| "contentDir"
			| "nav"
			| "docs"
			| "footer"
			| "language"
			| "ai"
			| "redirects"
		>
	> & {
		/** Whether each page gets a picture for link previews. */
		drawsImages: boolean;
		/** Where the config file is. */
		root: string;
		/** Folder with the pages of the versions that aren't stable. */
		versionsDir: string;
		versions: (DocsVersion & { folder: string })[];
		theme: {
			mode: "toggle" | "menu" | "toggle-menu";
			/** The `id` of the theme that people see first. */
			start: string;
			/** `light` and `dark` are the ids of their sides. */
			themes: { id: string; name: string; light?: string; dark?: string }[];
		};
		/** For the `themes` of Shiki. */
		codeThemes: Record<string, NonNullable<ThemeColors["code"]>>;
	};

export declare function defineConfig(config: CelestialConfig): CelestialConfig;
