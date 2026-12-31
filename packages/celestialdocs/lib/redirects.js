/**
 * Reads `redirects` from the config. An old address that ends with "/*" stands
 * for a whole folder, and becomes one entry for each page of the new folder.
 *
 * @param {Record<string, string>} redirects
 * @param {Set<string>} pages The addresses that the website has.
 * @returns {Map<string, string>} New addresses by the old ones.
 */
export function resolveRedirects(redirects, pages) {
	/** @type {Map<string, string>} */
	const result = new Map();
	const folders = [];
	for (const [from, to] of Object.entries(redirects)) {
		if (!from.startsWith("/") || /[?#]/.test(from)) {
			throw new Error(
				`"redirects" in the config has the old address "${from}". Write it as a path on this website, such as "/docs/install".`,
			);
		}
		if (!/^(\/|https?:\/\/)/.test(to)) {
			throw new Error(
				`"redirects" in the config sends "${from}" to "${to}". Write a path that starts with "/", or a whole address with "https://".`,
			);
		}
		if (from.endsWith("/*")) {
			if (!to.startsWith("/docs/") || !to.endsWith("/*")) {
				throw new Error(
					`"redirects" in the config sends the folder "${from}" to "${to}". A folder can only go to another folder of the documentation, such as "/docs/v2/*".`,
				);
			}
			folders.push([from.slice(0, -2), to.slice(0, -2)]);
			continue;
		}
		const old = trim(from);
		if (pages.has(old)) {
			throw new Error(
				`"redirects" in the config has "${from}", but there is a page with that address. Remove one of them.`,
			);
		}
		result.set(old, to);
	}

	// The more exact entry wins, and pages that exist stay.
	folders.sort(([a], [b]) => b.length - a.length);
	for (const [from, to] of folders) {
		const found = [...pages].filter(
			(page) => page === to || page.startsWith(`${to}/`),
		);
		if (found.length === 0) {
			throw new Error(
				`"redirects" in the config sends "${from}/*" to "${to}/*", but there are no pages in that folder.`,
			);
		}
		for (const page of found) {
			const old = from + page.slice(to.length);
			if (old && !pages.has(old) && !result.has(old)) result.set(old, page);
		}
	}
	return result;
}

/** @param {string} address */
const trim = (address) => address.replace(/\/+$/, "") || "/";
