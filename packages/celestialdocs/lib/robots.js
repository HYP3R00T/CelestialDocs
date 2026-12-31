/**
 * The names that AI companies give their crawlers, from their own pages:
 * https://developers.openai.com/api/docs/bots
 * https://support.claude.com/en/articles/8896518
 * https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers
 * https://support.apple.com/en-us/119829
 * https://docs.perplexity.ai/docs/resources/perplexity-crawlers
 * https://developers.facebook.com/docs/sharing/webmasters/web-crawlers
 * https://docs.mistral.ai/robots
 * https://developer.amazon.com/amazonbot
 * https://commoncrawl.org/ccbot
 */
export const crawlers = {
	training: [
		// Not a crawler, but a wish that several companies share. A draft:
		// https://datatracker.ietf.org/doc/draft-kelley-aipref-training-preference-signal/
		"__usage_ai-training",
		"GPTBot",
		"ClaudeBot",
		"Google-Extended",
		"Applebot-Extended",
		"Amazonbot",
		"meta-externalagent",
		"MistralAI-Training",
		"CCBot",
	],
	answers: [
		"OAI-SearchBot",
		"ChatGPT-User",
		"Claude-SearchBot",
		"Claude-User",
		"PerplexityBot",
		"Perplexity-User",
		"meta-webindexer",
		"meta-externalfetcher",
		"MistralAI-Index",
		"MistralAI-User",
		"Amzn-SearchBot",
		"Amzn-User",
	],
};

const reasons = {
	training: "AI models are not to be trained with this website.",
	answers: "AI assistants are not to use this website in their answers.",
};

/**
 * The text of `robots.txt`.
 *
 * @param {import("./types.ts").AiSettings} ai
 * @param {string} [sitemap] Its whole address.
 */
export function robotsText(ai, sitemap) {
	const groups = ["User-agent: *\nAllow: /"];
	for (const use of /** @type {const} */ (["training", "answers"])) {
		if (ai[use] !== false) continue;
		const names = crawlers[use].map((name) => `User-agent: ${name}`);
		groups.push(`# ${reasons[use]}\n${names.join("\n")}\nDisallow: /`);
	}
	// Without this, the website says nothing about training.
	if (ai.training) groups.push("User-agent: __usage_ai-training\nAllow: /");
	if (sitemap) groups.push(`Sitemap: ${sitemap}`);
	return `${groups.join("\n\n")}\n`;
}
