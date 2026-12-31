import { existsSync } from "node:fs";
import path from "node:path";
import { loadConfigFromFile } from "vite";
import { repositoryOf } from "./github.js";
import { checkOptions } from "./options.js";
import { resolveTheme } from "./themes.js";
import { resolveVersions } from "./versions.js";

const configNames = ["ts", "mts", "js", "mjs"].map(
	(extension) => `celestialdocs.config.${extension}`,
);

/**
 * Finds, loads and fills in the config of the project in `root`.
 *
 * @param {string} root
 * @returns {Promise<{ config: import("./types.ts").ResolvedConfig, files: string[], css: string, pictureColors: import("./social-image.js").Look["colors"], warnings: string[] }>}
 */
export async function loadConfig(root) {
	const file = configNames
		.map((name) => path.join(root, name))
		.find((candidate) => existsSync(candidate));

	const loaded = file
		? await loadConfigFromFile(
				{ command: "build", mode: "production" },
				file,
				root,
				// Hides advice about Vite configs, which this file is not.
				"error",
			)
		: null;

	const user = /** @type {import("./types.ts").CelestialConfig} */ (
		/** @type {unknown} */ (loaded?.config ?? { name: "Documentation" })
	);

	if (!user.name) {
		throw new Error(`${file} needs a "name" for the website.`);
	}

	const contentDir = path.resolve(root, user.contentDir ?? "content");

	const versionsDir = path.join(root, "versions");

	const { css, pictureColors, warnings, ...looks } = resolveTheme(user.theme);

	return {
		css,
		pictureColors,
		warnings: [...checkOptions(user), ...checkStars(user), ...warnings],
		config: {
			...user,
			...looks,
			description: user.description ?? "",
			language: checkLanguage(user.language ?? "en"),
			ai: user.ai ?? {},
			redirects: user.redirects ?? {},
			drawsImages: user.image === undefined,
			root,
			contentDir,
			versionsDir,
			nav: user.nav ?? [],
			docs:
				user.docs ??
				(existsSync(contentDir) ? [{ label: "Docs", icon: "book" }] : []),
			versions: resolveVersions(user.versions ?? [], {
				contentDir,
				versionsDir,
			}),
			footer: user.footer ?? [],
		},
		files: file
			? [
					file,
					...(loaded?.dependencies ?? []).map((name) =>
						path.resolve(root, name),
					),
				]
			: [],
	};
}

/** @param {import("./types.ts").CelestialConfig} config */
const checkStars = ({ stars, github }) =>
	stars && !repositoryOf(github)
		? [
				'"stars" in the config does nothing, because it needs "github" to be the address of a repository, such as "https://github.com/withastro/astro".',
			]
		: [];

/** @param {string} language */
function checkLanguage(language) {
	try {
		return Intl.getCanonicalLocales(language)[0];
	} catch {
		throw new Error(
			`"language" in the config is "${language}". Write a language code, such as "en", "de" or "pt-BR".`,
		);
	}
}
