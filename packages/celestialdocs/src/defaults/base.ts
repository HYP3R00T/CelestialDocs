import type { MiddlewareHandler } from "astro";
import { addBase, withBase } from "../../lib/base.js";

/** For a website in a folder: adds that folder to the links in every page. */
export const onRequest: MiddlewareHandler = async (_, next) => {
	const response = await next();
	const base = import.meta.env.BASE_URL;
	const location = response.headers.get("location");
	if (location) {
		const headers = new Headers(response.headers);
		headers.set("location", withBase(location, base));
		return new Response(response.body, { status: response.status, headers });
	}
	if (!response.headers.get("content-type")?.startsWith("text/html")) {
		return response;
	}
	const html = addBase(await response.text(), base);
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	return new Response(html, { status: response.status, headers });
};
