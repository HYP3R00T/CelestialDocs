import { type CollectionEntry, getCollection } from "astro:content";
import config from "virtual:celestialdocs/config";
import type { IconName } from "../../lib/types.ts";
import { type Version, versions } from "./versions.ts";

export type Doc = CollectionEntry<"docs">;
export type { Version };

export interface DocsGroup {
	label: string;
	pages: Doc[];
}

export interface DocsSection {
	label: string;
	icon: IconName;
	hint?: string;
	groups: DocsGroup[];
}

/** The id of a version's opening page is the name of its folder. */
export const docHref = (id: string) =>
	id === "index" ? "/docs" : `/docs/${id}`;

/** The version whose pages are in `content/docs`, if there are versions at all. */
export const stable = versions.find(({ folder }) => !folder);

/** The version that a page belongs to. */
export function versionOf(id: string) {
	const [first] = id.split("/");
	return versions.find(({ folder }) => folder === first) ?? stable;
}

/** The id of a page, given its path within a version. "guides/index" is "guides". */
function idIn(version: Version | undefined, file: string) {
	const path = file.replace(/\/index$/, "");
	if (!version?.folder) return path;
	return path === "index" ? version.folder : `${version.folder}/${path}`;
}

/** The path of a page within its version, which is the same in every version. */
function pathOf(id: string) {
	const folder = versionOf(id)?.folder;
	if (!folder) return id;
	return id === folder ? "index" : id.slice(folder.length + 1);
}

async function getDocs() {
	return new Map((await getCollection("docs")).map((doc) => [doc.id, doc]));
}

/** The sections of a version, with each page's content entry in place of its path. */
export async function getSections(version = stable): Promise<DocsSection[]> {
	const docs = await getDocs();
	const folder = version?.folder ? `versions/${version.folder}` : "docs";
	// Sections borrowed from the stable version can list pages that this one lacks.
	const borrowed = Boolean(version?.folder && !version.docs);

	return (version?.docs ?? config.docs)
		.map((section) => ({
			...section,
			groups: section.groups
				.map(({ label, pages }) => ({
					label,
					pages: pages.flatMap((path) => {
						const doc = docs.get(idIn(version, path));
						if (!doc && !borrowed) {
							throw new Error(
								`The "${label}" sidebar group lists "${path}", but there is no such file in content/${folder}.`,
							);
						}
						return doc ?? [];
					}),
				}))
				.filter(({ pages }) => pages.length > 0),
		}))
		.filter(({ groups }) => groups.length > 0);
}

/** Where a page sits: its version, section, group and neighbors in reading order. */
export async function getPlace(id: string) {
	const version = versionOf(id);
	const sections = await getSections(version);
	const section = sections.find(({ groups }) =>
		groups.some(({ pages }) => pages.some((page) => page.id === id)),
	);
	const group = section?.groups.find(({ pages }) =>
		pages.some((page) => page.id === id),
	);
	const pages = section?.groups.flatMap((item) => item.pages) ?? [];
	const index = pages.findIndex((page) => page.id === id);

	return {
		version,
		sections,
		section,
		group,
		previous: pages[index - 1],
		next: index < 0 ? undefined : pages[index + 1],
	};
}

/** The same page in another version, if that version has it. */
export async function findIn(version: Version | undefined, id: string) {
	const found = (await getDocs()).get(idIn(version, pathOf(id)));
	return found && docHref(found.id);
}

/** Every version, each with the address of the same page or else its first page. */
export async function getVersionLinks(id: string) {
	return Promise.all(
		versions.map(async (version) => {
			const [section] = await getSections(version);
			const first = section?.groups[0].pages[0].id ?? idIn(version, "index");
			return {
				...version,
				href: (await findIn(version, id)) ?? docHref(first),
				isCurrent: version === versionOf(id),
			};
		}),
	);
}

export type VersionLink = Awaited<ReturnType<typeof getVersionLinks>>[number];

/**
 * Keeps readers in the version they chose. Pages link to "/docs/quickstart" in
 * every version, so point those links at this version where it has the page.
 */
export async function keepVersion(html: string, version: Version | undefined) {
	if (!version?.folder) return html;
	const docs = await getDocs();
	return html.replace(
		/(<a\b[^>]*?\shref=")\/docs(?:\/([^"#?]*?))?\/?(?=["#?])/g,
		(link, start: string, id = "index") => {
			const target = idIn(version, id);
			return versionOf(id)?.folder || !docs.has(target)
				? link
				: `${start}${docHref(target)}`;
		},
	);
}
