import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { slug } from "github-slugger";

/**
 * Turns a file into the part of the address after "/docs/":
 * "content/guides/deploy.mdx" is "guides/deploy", and the same file in
 * "versions/v1.3" is "v1.3/guides/deploy". A version's name stays as written.
 *
 * @param {string} file An absolute path.
 * @param {{ contentDir: string, versionsDir: string }} folders
 */
export function docId(file, { contentDir, versionsDir }) {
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

/**
 * The address of every documentation page, such as "/docs/guides/deploy".
 *
 * @param {{ contentDir: string, versionsDir: string, versions: { folder: string }[] }} config
 */
export function docAddresses(config) {
	const { contentDir, versionsDir, versions } = config;
	const folders = [
		contentDir,
		...versions
			.filter(({ folder }) => folder)
			.map(({ folder }) => path.join(versionsDir, folder)),
	];
	return new Set(
		folders
			.filter((folder) => existsSync(folder))
			.flatMap((folder) =>
				readdirSync(folder, { recursive: true, encoding: "utf8" })
					.filter((name) => /^[^_].*\.mdx?$/.test(path.basename(name)))
					.map((name) => docId(path.join(folder, name), config)),
			)
			.map((id) => (id === "index" ? "/docs" : `/docs/${id}`)),
	);
}
