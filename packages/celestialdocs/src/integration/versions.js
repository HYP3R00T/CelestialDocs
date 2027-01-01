import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Checks the versions in a config and fills in their folders. The stable
 * version has no folder of its own, because it is in `content`.
 *
 * @param {import("./types.ts").DocsVersion[]} versions
 * @param {{ contentDir: string, versionsDir: string }} folders Absolute paths.
 */
export function resolveVersions(versions, { contentDir, versionsDir }) {
	if (versions.length === 0) return [];

	const stable = versions.filter(({ status }) => status === "stable");
	if (stable.length !== 1) {
		throw new Error(
			`"versions" needs exactly one version with status "stable", but has ${stable.length}.`,
		);
	}

	/** @type {Set<string>} */
	const folders = new Set();

	return versions.map((version) => {
		const { label, status, released } = version;
		if (released && !isDate(released)) {
			throw new Error(
				`Version "${label}" has the release date "${released}". Write it as year-month-day, such as "2026-12-31".`,
			);
		}

		if (status === "stable") return { ...version, folder: "" };

		const folder = version.folder ?? label;
		if (!/^[\w-][\w.-]*$/.test(folder)) {
			throw new Error(
				`Version "${label}" needs a "folder" with only letters, numbers, dots, dashes and underscores.`,
			);
		}
		if (folders.has(folder)) {
			throw new Error(`Two versions use the folder "${folder}".`);
		}
		folders.add(folder);

		if (!existsSync(path.join(versionsDir, folder))) {
			throw new Error(
				`Version "${label}" needs the folder "${path.join(versionsDir, folder)}".`,
			);
		}
		for (const name of [folder, `${folder}.md`, `${folder}.mdx`]) {
			if (existsSync(path.join(contentDir, name))) {
				throw new Error(
					`Version "${label}" and "${path.basename(contentDir)}/${name}" would have the same address. Rename one of them.`,
				);
			}
		}
		return { ...version, folder };
	});
}

/** @param {string} text */
function isDate(text) {
	const date = new Date(`${text}T00:00:00Z`);
	return (
		!Number.isNaN(date.getTime()) &&
		date.toISOString().startsWith(text) &&
		text.length === 10
	);
}
