import config from "virtual:celestialdocs/config";
import type { APIRoute } from "astro";
import { robotsText } from "../integration/robots.js";

export const GET: APIRoute = ({ site }) =>
	new Response(
		robotsText(config.ai, site && new URL("/sitemap-index.xml", site).href),
		{ headers: { "Content-Type": "text/plain; charset=utf-8" } },
	);
