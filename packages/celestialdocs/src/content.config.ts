import { defineCollection } from "astro:content";
import path from "node:path";
import config from "virtual:celestialdocs/config";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { slug } from "github-slugger";
import type { IconName } from "../lib/types.ts";
import { iconProblem } from "./lib/icons.ts";
import { versions } from "./lib/versions.ts";

const { root, contentDir, versionsDir } = config;
const folders = [
	contentDir,
	...versions
		.filter(({ folder }) => folder)
		.map(({ folder }) => path.join(versionsDir, folder)),
];

/**
 * Turns a file path into the part of the address after "/docs/":
 * "content/guides/deploy.mdx" is "guides/deploy", and the same file in
 * "versions/v1.3" is "v1.3/guides/deploy". A version's name stays as written.
 */
function toId(entry: string) {
	const file = path.resolve(root, entry);
	const isVersion = file.startsWith(versionsDir + path.sep);
	const segments = path
		.relative(isVersion ? versionsDir : contentDir, file)
		.replace(/\.mdx?$/, "")
		.split(path.sep);
	const prefix = isVersion ? segments.splice(0, 1) : [];
	return [...prefix, ...segments.map((segment) => slug(segment))]
		.join("/")
		.replace(/\/index$/, "");
}

const docs = defineCollection({
	loader: glob({
		base: root,
		pattern: folders.map((folder) => {
			const name = path.relative(root, folder).split(path.sep).join("/");
			return `${name}/**/[^_]*.{md,mdx}`;
		}),
		generateId: ({ entry }) => toId(entry),
	}),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		icon: z
			.string()
			.default("document-text")
			.superRefine((name, context) => {
				const message = iconProblem(name);
				if (message) context.addIssue({ code: "custom", message });
			})
			.transform((name) => name as IconName),
		/** The place among the pages of the same folder. Those without it come after. */
		order: z.number().optional(),
		/** Whether the sidebar shows the page. */
		sidebar: z.boolean().default(true),
	}),
});

export const collections = { docs };
