import type { ImageMetadata } from "astro";
import type { IconName, Link } from "../../../lib/types.ts";

export type { IconName, Link };

/** What every block has. */
export interface Block {
	/** Lets links such as "#features" lead to the block. */
	id?: string;
	/** A few words above the title. */
	eyebrow?: string;
	title?: string;
	text?: string;
}

/** A tab that shows a command, for several package managers or systems. */
export interface Command {
	label: string;
	icon?: IconName;
	variants: { label: string; command: string }[];
	note?: string;
	link?: Link;
}

/** A picture made from text, so it follows the theme and stays sharp. */
export type Visual =
	| {
			type: "terminal";
			command: string;
			lines: { text: string; detail?: string; depth?: number }[];
	  }
	| {
			type: "code";
			/** Shown above the code. */
			file?: string;
			/** The language of the code, such as "ts" or "python". */
			language: string;
			code: string;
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
			message?: string;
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
			/** Shown in a code block. */
			command?: string;
			/** Show one half in the light theme and the other in the dark one. */
			bothThemes?: boolean;
	  }
	| {
			type: "image";
			/** A path in `public`, or an imported image. */
			src: string | ImageMetadata;
			alt: string;
	  };
