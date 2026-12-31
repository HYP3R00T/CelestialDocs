/** The attributes that lead to an element by its id. */
const attribute =
	/(\s(?:id|for|popovertarget|commandfor|aria-(?:controls|labelledby|describedby|owns|details))=")([^"]+)(")|(\shref="#)([^"]+)(")/g;
const tag = /<[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>/gi;

/**
 * Gives an example ids of its own, because the page around it can have the same
 * headings. What leads from one place in the example to another still does.
 */
export function withOwnIds(html: string, prefix: string) {
	const ids = new Set<string>();
	for (const [text] of html.matchAll(tag)) {
		const id = text.match(/\sid="([^"]+)"/)?.[1];
		if (id) ids.add(id);
	}
	const rename = (names: string) =>
		names
			.split(" ")
			.map((name) => (ids.has(name) ? `${prefix}${name}` : name))
			.join(" ");
	return html.replace(tag, (text) =>
		text.replace(attribute, (_, start, names, end, link, target, close) =>
			link
				? `${link}${rename(target)}${close}`
				: `${start}${rename(names)}${end}`,
		),
	);
}
