/**
 * A website can be in a folder of its address, such as "/project" on GitHub
 * Pages. People write links as if it weren't, such as "/docs", and what is here
 * adds the folder to them.
 */

/** Attributes with one address. */
const attributes = ["href", "src", "poster", "action", "data"];

/** What Astro writes, which has the folder already. */
const isBuilt = /^\/(?:_astro|_image|@|src\/|node_modules\/)/;

/**
 * The folder of an address, such as "/project", or nothing.
 *
 * @param {string | undefined} address
 */
export function baseOf(address) {
	if (!address) return "";
	if (!URL.canParse(address) || !/^https?:/.test(address)) {
		throw new Error(
			`"site" in the config is "${address}". Write the whole address, such as "https://docs.example.com".`,
		);
	}
	return new URL(address).pathname.replace(/\/+$/, "");
}

/**
 * Adds the folder to an address within the website. Others stay as they are.
 *
 * @param {string} address
 * @param {string} base Such as "/project". With "" or "/", nothing changes.
 */
export function withBase(address, base) {
	const folder = base.replace(/\/+$/, "");
	if (!folder || !/^\/(?!\/)/.test(address)) return address;
	if (address === folder || address.startsWith(`${folder}/`)) {
		// A website in "/docs" has its documentation in "/docs/docs", so there the
		// start of an address says too little.
		const isAmbiguous = `${folder}/`.startsWith("/docs/");
		if (!isAmbiguous || isBuilt.test(address.slice(folder.length))) {
			return address;
		}
	}
	return folder + address;
}

/**
 * Adds the folder to every address in a page.
 *
 * @param {string} html
 * @param {string} base
 */
export const addBase = (html, base) =>
	changeAddresses(html, (address) => withBase(address, base));

/**
 * Changes every address in the tags of a page.
 *
 * @param {string} html
 * @param {(address: string) => string} change
 */
export function changeAddresses(html, change) {
	// Tags with their attributes. Comments, and what is in scripts and styles,
	// match as a whole, so that nothing in them changes.
	const parts =
		/<!--[\s\S]*?-->|(<(script|style)\b(?:"[^"]*"|'[^']*'|[^"'>])*>)([\s\S]*?<\/\2\s*>)|<[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>/gi;
	return html.replace(parts, (part, opening, _name, rest) => {
		if (part.startsWith("<!--")) return part;
		return opening ? inTag(opening, change) + rest : inTag(part, change);
	});
}

/**
 * @param {string} tag
 * @param {(address: string) => string} add
 */
function inTag(tag, add) {
	const prefix = (
		/** @type {string} */ _,
		/** @type {string} */ before,
		/** @type {string} */ address,
	) => before + add(address);
	return tag.replace(
		/(\s)([^\s"'>/=]+)(\s*=\s*)("[^"]*"|'[^']*')/g,
		(all, space, name, equals, quoted) => {
			const quote = quoted[0];
			const value = quoted.slice(1, -1);
			const key = name.toLowerCase();
			let changed = value;
			if (attributes.includes(key)) changed = add(value);
			else if (key === "srcset") {
				changed = value.replace(/(^|,\s+|,(?=\/))(\/\S*)/g, prefix);
			} else if (key === "style") {
				changed = value.replace(
					/(url\((?:&quot;|&#39;|["'])?)(\/[^)"'&]*)/g,
					prefix,
				);
			}
			return changed === value
				? all
				: `${space}${name}${equals}${quote}${changed}${quote}`;
		},
	);
}
