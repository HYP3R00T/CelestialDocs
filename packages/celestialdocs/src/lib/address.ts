import { withBase } from "../integration/base.js";

/**
 * The address of something on this website for other places, such as search
 * engines: with its folder, and with "https://" once `site` is set.
 */
export function outside(address: string, site: URL | undefined) {
	const path = withBase(address, import.meta.env.BASE_URL);
	return site && /^\/(?!\/)/.test(path) ? new URL(path, site).href : path;
}

/** Built pages are folders, so their addresses end with a slash. */
export const outsidePage = (address: string, site: URL | undefined) =>
	outside(address, site).replace(/\/?$/, "/");

/** Data for a script in a page. A "<" could end the script. */
export const toJson = (data: object) =>
	JSON.stringify(data).replaceAll("<", "\\u003c");
