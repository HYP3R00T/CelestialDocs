import { defineCollection } from "astro:content";
import path from "node:path";
import config from "virtual:celestialdocs/config";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { docId } from "./integration/doc-files.js";
import type { IconName } from "./integration/types.ts";
import { iconProblem } from "./lib/icons.ts";
import { versions } from "./lib/versions.ts";

const { root, contentDir, versionsDir } = config;
const folders = [
	contentDir,
	...versions
		.filter(({ folder }) => folder)
		.map(({ folder }) => path.join(versionsDir, folder)),
];

const docs = defineCollection({
	loader: glob({
		base: root,
		pattern: folders.map((folder) => {
			const name = path.relative(root, folder).split(path.sep).join("/");
			return `${name}/**/[^_]*.{md,mdx}`;
		}),
		generateId: ({ entry }) => docId(path.resolve(root, entry), config),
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
		/** The title in search results and in the browser tab, if the usual one says too little. */
		searchTitle: z.string().optional(),
		/** The picture in link previews: a file in `public`. `false` is for none. */
		image: z.union([z.string(), z.literal(false)]).optional(),
		/** Keep the page out of search engines, the sitemap and `llms.txt`. */
		hidden: z.boolean().default(false),
	}),
});

export const collections = { docs };
