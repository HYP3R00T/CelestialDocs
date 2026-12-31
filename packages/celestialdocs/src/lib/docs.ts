import { type CollectionEntry, getCollection } from "astro:content";
import config from "virtual:celestialdocs/config";
import {
	type FilledGroup,
	type FilledSection,
	fillSections,
} from "./sidebar.ts";
import { isHidden, type Version, versions } from "./versions.ts";

export type Doc = CollectionEntry<"docs">;
export type { Version };
export { isHidden, versions };

export type DocsGroup = FilledGroup<Doc>;
export type DocsSection = FilledSection<Doc>;

/** The id of a version's opening page is the name of its folder. */
export const docHref = (id: string) =>
	id === "index" ? "/docs" : `/docs/${id}`;

/** The version whose pages are in `content`, if there are versions at all. */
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

/** The sections of a version, with the pages that the config names or the folders have. */
export async function getSections(version = stable): Promise<DocsSection[]> {
	const docs = await getCollection(
		"docs",
		({ id }) => versionOf(id) === version,
	);
	return fillSections(version?.docs ?? config.docs, docs, {
		pathOf: ({ id }) => pathOf(id),
		place: version?.folder ? `versions/${version.folder}` : "content",
		// Sections borrowed from the stable version can list pages that this one lacks.
		isBorrowed: Boolean(version?.folder && !version.docs),
	});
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
	const link = await linksIn(version);
	return html.replace(
		/(<a\b[^>]*?\shref=")(\/docs[^"]*)/g,
		(all, start: string, address: string) => {
			const target = link(address);
			return target ? start + target : all;
		},
	);
}

/** Finds the page in a version that a link such as "/docs/quickstart#start" is about. */
export async function linksIn(version: Version | undefined) {
	const docs = await getDocs();
	return (address: string) => {
		const match = address.match(/^\/docs(?:\/([^#?]*?))?\/?([#?].*)?$/);
		if (!version?.folder || !match) return;
		const [, id = "index", rest = ""] = match;
		const target = idIn(version, id);
		if (versionOf(id)?.folder || !docs.has(target)) return;
		return docHref(target) + rest;
	};
}

/** One path for each version that isn't the stable one, for routes in "/docs/[version]". */
export const versionPaths = () =>
	versions
		.filter(({ folder }) => folder)
		.map((version) => ({
			params: { version: version.folder },
			props: { version },
		}));
