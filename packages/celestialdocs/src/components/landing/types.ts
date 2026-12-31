import type { ImageMetadata } from "astro";
import type { IconName, Link } from "../../../lib/types.ts";

export type { IconName, Link };

/** What every block has. */
export interface Block {
	/** Lets links such as "#features" lead to the block. */
	id?: string;
	/** A few words above the title. */
	eyebrow?: string;
	/** The heading of the block. */
	title?: string;
	/** A sentence or two below the title. */
	text?: string;
}

/** A tab that shows a command, for several package managers or systems. */
export interface Command {
	/** The name of the tab. With one command, there are no tabs. */
	label: string;
	/** An icon beside the label. */
	icon?: IconName;
	/** The command for each package manager or system. */
	variants: {
		/** The name of the tab, such as "npm". */
		label: string;
		/** The command to copy. */
		command: string;
	}[];
	/** Small print below the command. */
	note?: string;
	/** A link at the right of the note. */
	link?: Link;
}

/** A picture made from text, so it follows the theme and stays sharp. */
export type Visual =
	| {
			/** A command and its output. */
			type: "terminal";
			/** The command, without the "$". */
			command: string;
			/** The output. `detail` is softer text, and `depth` indents the line. */
			lines: { text: string; detail?: string; depth?: number }[];
	  }
	| {
			/** Highlighted code. */
			type: "code";
			/** Shown above the code. */
			file?: string;
			/** The language of the code, such as "ts" or "python". */
			language: string;
			/** The code, as one string. */
			code: string;
	  }
	| {
			/** A list that gets ticked off. */
			type: "flow";
			/** What it starts with, such as the name of a file. */
			from: string;
			/** The lines to tick off, with `detail` at the right. */
			steps: { name: string; detail: string }[];
			/** A sentence below the list. */
			result: string;
	  }
	| {
			/** Names and values. */
			type: "table";
			/** The lines of the table. */
			rows: { key: string; value: string }[];
			/** A sentence below the table. */
			message?: string;
	  }
	| {
			/** A search box with results. */
			type: "search";
			/** The words in the search box. */
			query: string;
			/** The results. The first one is highlighted. */
			results: { title: string; detail: string }[];
	  }
	| {
			/** A small documentation page. */
			type: "page";
			/** The names in the sidebar. */
			sidebar: string[];
			/** Position in `sidebar` of the page that is open. */
			current: number;
			/** The first sentence of the page. */
			text: string;
			/** Shown in a code block. */
			command?: string;
			/** Show one half in the light theme and the other in the dark one. */
			bothThemes?: boolean;
	  }
	| {
			/** An image file. */
			type: "image";
			/** A path in `public`, or an imported image. */
			src: string | ImageMetadata;
			/** What the image shows, for people who can't see it. */
			alt: string;
	  };
