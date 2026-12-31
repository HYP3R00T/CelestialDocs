/**
 * Changes the titles that are in a part of the page. A `Title` can't see what
 * is around it, so the hero, a feature and a chapter set the level of the
 * heading for it. A title with a level of its own stays as it is.
 */
export function setLevel(html: string | undefined, level: 1 | 3) {
	const pattern = /<h2 data-title(?:="[^"]*")?([^>]*>[\s\S]*?)<\/h2>/;
	// A page has one main title, so another one in the hero is a normal heading.
	return (html ?? "").replace(
		level === 1 ? pattern : new RegExp(pattern, "g"),
		(_, rest) => `<h${level}${rest}</h${level}>`,
	);
}

/** Leaves out the arrivals of titles and texts whose block arrives as a whole. */
export const withoutArrivals = (html: string | undefined) =>
	(html ?? "").replace(
		/(class="block-(?:title|text|actions)) (?:print|rise)\b/g,
		"$1",
	);
