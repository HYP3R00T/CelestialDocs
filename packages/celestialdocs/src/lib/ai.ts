import { getCollection } from "astro:content";
import config from "virtual:celestialdocs/config";
import { outside, outsidePage } from "./address.ts";
import {
	type Doc,
	docHref,
	findIn,
	getSections,
	linksIn,
	stable,
	type Version,
	versionOf,
	versions,
} from "./docs.ts";
import { changeLinks, plainFences, toMarkdown } from "./markdown.ts";

/** The address of a page as Markdown. */
export const markdownHref = (id: string) => `/docs/${id}.md`;

/** The address of the list of pages for AI tools, for one version. */
export const llmsHref = (version?: Version) =>
	version?.folder ? `/docs/${version.folder}/llms.txt` : "/llms.txt";

/** What readers of an old or an upcoming page should know first. */
async function versionNote(doc: Doc, site?: URL) {
	const version = versionOf(doc.id);
	if (!version?.folder) return "";
	const state = {
		stable: "",
		upcoming: `${version.label} isn't released yet.`,
		archived: `${version.label} is archived and no longer maintained.`,
	};
	const about = version.status
		? state[version.status]
		: `This page is about ${version.label}, an earlier version.`;
	const href = (await findIn(stable, doc.id)) ?? "/docs";
	return `> ${about} The stable version is ${stable?.label}: ${outsidePage(href, site)}\n\n`;
}

/** A page for AI tools: its text as Markdown, and where it is from. */
export async function pageMarkdown(doc: Doc, site?: URL) {
	const link = await linksIn(versionOf(doc.id));
	const text = changeLinks(plainFences(toMarkdown(doc)), (address) =>
		outside(link(address) ?? address, site),
	);
	const source = site
		? `Source: ${outsidePage(docHref(doc.id), site)}\n\n`
		: "";
	return `# ${doc.data.title}\n\n${doc.data.description}\n\n${source}${await versionNote(doc, site)}${text.trim()}\n`;
}

/** The pages of a version in the order of the sidebar, in named groups. */
async function getGroups(version?: Version) {
	const sections = await getSections(version);
	const isVisible = ({ data }: Doc) => !data.hidden;
	const groups = sections.flatMap(({ label, groups }) =>
		groups.map((group) => ({
			label:
				[sections.length > 1 && label, group.label]
					.filter(Boolean)
					.join(": ") || label,
			pages: group.pages.filter(isVisible),
		})),
	);
	const listed = new Set(groups.flatMap(({ pages }) => pages));
	const others = await getCollection(
		"docs",
		(doc) => versionOf(doc.id) === version && isVisible(doc),
	);
	return [
		...groups,
		{
			label: "More pages",
			pages: others.filter(
				({ id }) => ![...listed].some((page) => page.id === id),
			),
		},
	].filter(({ pages }) => pages.length > 0);
}

const nameOf = (version?: Version) =>
	version ? `${config.name} ${version.label}` : config.name;

/** The list of pages for AI tools. See https://llmstxt.org. */
export async function llmsText(version: Version | undefined, site?: URL) {
	const groups = await getGroups(version);
	const lists = groups.map(({ label, pages }) => {
		const items = pages.map(
			({ id, data }) =>
				`- [${data.title}](${outside(markdownHref(id), site)}): ${data.description}`,
		);
		return `## ${label}\n\n${items.join("\n")}`;
	});
	const others = versions.filter((other) => other !== version);
	if (others.length > 0) {
		const items = others.map(
			(other) =>
				`- [${other.label}](${outside(llmsHref(other), site)}): ${other.status ?? "earlier version"}`,
		);
		lists.push(`## Other versions\n\n${items.join("\n")}`);
	}
	const full = outside(llmsHref(version).replace("llms", "llms-full"), site);
	return `${[
		`# ${nameOf(version)}`,
		config.description && `> ${config.description}`,
		`Each link leads to a page as Markdown.${site ? " It starts with its source, the address to cite." : ""} All pages are in one file at ${full}.`,
		...lists,
	]
		.filter(Boolean)
		.join("\n\n")}\n`;
}

/** Every page of a version in one file. */
export async function llmsFullText(version: Version | undefined, site?: URL) {
	const pages = (await getGroups(version)).flatMap(({ pages }) => pages);
	const texts = await Promise.all(pages.map((doc) => pageMarkdown(doc, site)));
	return texts.join("\n---\n\n");
}

export const asText = (text: string) =>
	new Response(text, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});

/** Whether there is an `llms.txt`. Not without documentation, or when AI tools are asked to stay away. */
export const hasLlms = config.docs.length > 0 && config.ai.answers !== false;

/** For an address that this website doesn't have. Astro then writes no file. */
export const notFound = () => new Response(null, { status: 404 });
