import { defineCollection } from "astro:content";
import path from "node:path";
import config from "virtual:celestialdocs/config";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const docs = defineCollection({
	loader: glob({
		base: path.join(config.contentDir, "docs"),
		pattern: "**/[^_]*.{md,mdx}",
	}),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		icon: z.string().default("file"),
	}),
});

export const collections = { docs };
