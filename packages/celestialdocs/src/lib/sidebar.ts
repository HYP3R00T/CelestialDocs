import { slug } from "github-slugger";
import type { DocsSection, SidebarFolder } from "../integration/types.ts";

/** What the sidebar needs to know about a page. */
export interface SidebarPage {
	id: string;
	filePath?: string;
	data: { title: string; order?: number; sidebar?: boolean };
}

export interface FilledGroup<Page> {
	/** Missing for pages that are in the sidebar without a group. */
	label?: string;
	pages: Page[];
}

export interface FilledSection<Page> extends Omit<DocsSection, "groups"> {
	groups: FilledGroup<Page>[];
}

interface Options<Page> {
	/** The path of a page within its version, such as "guides/install". */
	pathOf: (page: Page) => string;
	/** The folder of the version, for messages. */
	place: string;
	/** Skips what the config names but this version lacks. */
	isBorrowed?: boolean;
}

/** Stands for every page that the config doesn't mention. */
const rest = "...";

/** Numbers in names sort by value, so "v10" comes after "v9". */
const { compare } = new Intl.Collator("en", { numeric: true });

const isShown = ({ data }: SidebarPage) => data.sidebar !== false;

const isFolder = (item: object): item is SidebarFolder => "folder" in item;

/** Accepts paths as people write them: "Guides/", "guides" and "./guides" are the same. */
const toFolder = (path: string) =>
	path
		.split("/")
		.filter((segment) => segment && segment !== ".")
		.map((segment) => slug(segment))
		.join("/");

/** "guides/index" has the address "guides". */
const toPath = (path: string) => toFolder(path).replace(/\/index$/, "");

const isInside = (folder: string, parent: string) =>
	parent === "" || folder === parent || folder.startsWith(`${parent}/`);

/** "getting-started" is "Getting started". Capitals in the name stay. */
function toLabel(name: string) {
	const words = name.replace(/[-_]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

interface Located<Page> {
	page: Page;
	path: string;
	folder: string;
	/** The name of the folder, as on disk. */
	name: string;
	/** Whether it opens its folder. */
	isIndex: boolean;
}

/** Where the file of a page is. */
function locate<Page extends SidebarPage>(
	page: Page,
	path: string,
): Located<Page> {
	const names = (page.filePath ?? `${page.id}.md`).split("/");
	const isIndex = /^index\.mdx?$/i.test(names.pop() ?? "");
	const segments = path.split("/");
	// The path of an index page is already that of its folder.
	if (!isIndex || path === "index") segments.pop();
	return {
		page,
		path,
		folder: segments.join("/"),
		name: segments.length > 0 ? (names.at(-1) ?? "") : "",
		isIndex,
	};
}

/** The index page of the folder, then pages with an `order`, then the others by title. */
function sortPages<Page extends SidebarPage>(
	items: Located<Page>[],
	folder: string,
) {
	const rank = ({ isIndex, folder: own, page }: Located<Page>) =>
		isIndex && own === folder
			? Number.NEGATIVE_INFINITY
			: (page.data.order ?? Number.POSITIVE_INFINITY);
	return items.sort((a, b) => {
		const [left, right] = [rank(a), rank(b)];
		if (left !== right) return left < right ? -1 : 1;
		return compare(a.page.data.title, b.page.data.title);
	});
}

/** A folder comes right before those in it, so compare one folder at a time. */
function compareFolders(a: string, b: string) {
	const [left, right] = [a.split("/"), b.split("/")];
	const at = left.findIndex((segment, index) => segment !== right[index]);
	return at < 0 ? -1 : compare(left[at], right[at] ?? "");
}

/**
 * Splits pages into those that are directly in a folder, and a group for each
 * folder below. A folder in `lone` has only an index page, so it needs no group.
 */
function arrange<Page extends SidebarPage>(
	items: Located<Page>[],
	folder: string,
	lone: Set<string>,
) {
	const folders = new Map<string, Located<Page>[]>();
	for (const item of items) {
		const home =
			lone.has(item.folder) && item.folder !== folder
				? item.folder.split("/").slice(0, -1).join("/")
				: item.folder;
		folders.set(home, [...(folders.get(home) ?? []), item]);
	}
	const direct = folders.get(folder) ?? [];
	folders.delete(folder);
	return {
		direct: sortPages(direct, folder),
		groups: [...folders]
			.sort(([a], [b]) => compareFolders(a, b))
			.map(([name, group]) => ({
				label: labelOf(group, name),
				items: sortPages(group, name),
			})),
	};
}

/** The name of a folder for readers, from its name on disk. */
function labelOf<Page>(items: Located<Page>[], folder: string) {
	const name = items.find((item) => item.folder === folder)?.name;
	return toLabel(name || (folder.split("/").at(-1) ?? folder));
}

/**
 * Fills the sections of a version with its pages. What the config leaves open
 * comes from the folders.
 */
export function fillSections<Page extends SidebarPage>(
	sections: DocsSection[],
	docs: Page[],
	{ pathOf, place, isBorrowed = false }: Options<Page>,
): FilledSection<Page>[] {
	const all = docs.map((page) => locate(page, pathOf(page)));
	const byPath = new Map(all.map((item) => [item.path, item]));

	const plan = sections.map((section) => ({
		section,
		folder: toFolder(section.folder ?? ""),
		items: section.groups ?? [rest],
	}));

	const find = (path: string, list: string) => {
		const item = byPath.get(toPath(path));
		if (!item && !isBorrowed) {
			throw new Error(
				`The ${list} lists "${path}", but there is no such file in ${place}.`,
			);
		}
		return item ?? [];
	};
	const checkFolder = (folder: string, name: string, list: string) => {
		if (isBorrowed || all.some((item) => isInside(item.folder, folder))) return;
		throw new Error(
			`The ${list} uses the folder "${name}", but there are no pages in ${place}/${folder}.`,
		);
	};

	// Pages and folders that the config names are not part of what is left.
	const named = new Set<Located<Page>>();
	const claims = new Map<string, unknown>();
	const claim = (folder: string, owner: unknown, name: string) => {
		if (claims.has(folder)) {
			throw new Error(
				folder
					? `The sidebar has the folder "${name}" in two places. Remove one of them.`
					: `Two places in the sidebar take every page that is left. Keep one "${rest}", or give a section its own "folder".`,
			);
		}
		claims.set(folder, owner);
	};

	const listOf = (label?: string) => `"${label}" sidebar group`;
	for (const { section, items } of plan) {
		for (const item of items) {
			if (item === rest) continue;
			if (typeof item === "string") {
				for (const page of [find(item, `"${section.label}" section`)].flat())
					named.add(page);
			} else if (isFolder(item)) {
				const folder = toFolder(item.folder);
				const list = listOf(item.label ?? item.folder);
				checkFolder(folder, item.folder, list);
				claim(folder, item, item.folder);
				for (const name of item.first ?? [])
					for (const page of [find(`${folder}/${name}`, list)].flat())
						named.add(page);
			} else {
				for (const path of item.pages)
					for (const page of [find(path, listOf(item.label))].flat())
						named.add(page);
			}
		}
	}
	for (const { section, folder, items } of plan) {
		if (section.folder)
			checkFolder(folder, section.folder, `"${section.label}" section`);
		// A group with the same folder as its section takes the pages.
		const isTaken = items.some(
			(item) =>
				typeof item === "object" &&
				isFolder(item) &&
				toFolder(item.folder) === folder,
		);
		if (isTaken) continue;
		const rests = items.filter((item) => item === rest);
		if (rests.length === 0 && section.folder) claim(folder, section, folder);
		for (const _ of rests) claim(folder, section, folder);
	}

	// A page belongs to the closest folder that the config names.
	const closest = [...claims.keys()].sort((a, b) => b.length - a.length);
	const left = all.filter((item) => !named.has(item) && isShown(item.page));
	const take = (owner: unknown) =>
		left.filter((item) => {
			const folder = closest.find((name) => isInside(item.folder, name));
			return folder !== undefined && claims.get(folder) === owner;
		});

	const shown = all.filter((item) => isShown(item.page));
	const lone = new Set(
		shown
			.filter(
				(item) =>
					item.isIndex &&
					item.folder &&
					!shown.some(
						(other) => other !== item && isInside(other.folder, item.folder),
					),
			)
			.map(({ folder }) => folder),
	);

	return plan
		.map(({ section, folder, items }) => {
			const groups: FilledGroup<Page>[] = [];
			const add = (label: string | undefined, found: Located<Page>[]) => {
				const pages = found.map(({ page }) => page).filter(isShown);
				if (pages.length === 0) return;
				// Single pages in a row are one list, so that they sit close together.
				const last = groups.at(-1);
				if (label === undefined && last && last.label === undefined)
					last.pages.push(...pages);
				else groups.push({ label, pages });
			};

			for (const item of items) {
				if (item === rest) {
					const { direct, groups: below } = arrange(
						take(section),
						folder,
						lone,
					);
					add(undefined, direct);
					for (const group of below) add(group.label, group.items);
				} else if (typeof item === "string") {
					add(undefined, [find(item, "")].flat());
				} else if (isFolder(item)) {
					const base = toFolder(item.folder);
					const first = (item.first ?? []).flatMap((name) =>
						find(`${base}/${name}`, ""),
					);
					const { direct, groups: below } = arrange(take(item), base, lone);
					// The index page stays on top, unless `first` has a place for it.
					const at = direct.findIndex(
						({ isIndex, folder: own }) => isIndex && own === base,
					);
					direct.splice(at + 1, 0, ...first);
					add(item.label ?? labelOf(all, base), direct);
					for (const group of below) add(group.label, group.items);
				} else {
					add(
						item.label,
						item.pages.flatMap((path) => find(path, "")),
					);
				}
			}
			return { ...section, groups };
		})
		.filter(({ groups }) => groups.length > 0);
}
