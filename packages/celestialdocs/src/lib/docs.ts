import { type CollectionEntry, getCollection } from "astro:content";
import config from "virtual:celestialdocs/config";

export type Doc = CollectionEntry<"docs">;

export interface DocsGroup {
	label: string;
	pages: Doc[];
}

export const docHref = (id: string) =>
	id === "index" ? "/docs" : `/docs/${id}`;

/** The configured sections, with each page's content entry in place of its path. */
export async function getSections() {
	const docs = new Map(
		(await getCollection("docs")).map((doc) => [doc.id, doc]),
	);

	return config.docs.map((section) => ({
		...section,
		groups: section.groups.map(
			({ label, pages }): DocsGroup => ({
				label,
				pages: pages.map((id) => {
					const doc = docs.get(id);
					if (!doc) {
						throw new Error(
							`The "${label}" sidebar group lists "${id}", but there is no such file in content/docs.`,
						);
					}
					return doc;
				}),
			}),
		),
	}));
}

/** Where a page sits: its section, group and neighbors in reading order. */
export async function getPlace(id: string) {
	const sections = await getSections();
	const section = sections.find(({ groups }) =>
		groups.some(({ pages }) => pages.some((page) => page.id === id)),
	);
	const group = section?.groups.find(({ pages }) =>
		pages.some((page) => page.id === id),
	);
	const pages = section?.groups.flatMap((item) => item.pages) ?? [];
	const index = pages.findIndex((page) => page.id === id);

	return {
		sections,
		section,
		group,
		previous: pages[index - 1],
		next: index < 0 ? undefined : pages[index + 1],
	};
}
