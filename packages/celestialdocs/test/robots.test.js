import assert from "node:assert/strict";
import { test } from "node:test";
import { robotsText } from "../src/integration/robots.js";

const sitemap = "https://example.com/sitemap-index.xml";

test("everyone may read the website by default", () => {
	assert.equal(
		robotsText({}, sitemap),
		`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`,
	);
	assert.equal(robotsText({}), "User-agent: *\nAllow: /\n");
});

test("each use of AI has its own crawlers", () => {
	const training = robotsText({ training: false });
	assert.match(
		training,
		/User-agent: GPTBot\n(User-agent: .+\n)+Disallow: \/\n$/,
	);
	assert.match(training, /User-agent: __usage_ai-training\n/);
	assert.doesNotMatch(training, /OAI-SearchBot/);

	const answers = robotsText({ answers: false });
	assert.match(
		answers,
		/User-agent: OAI-SearchBot\n(User-agent: .+\n)+Disallow: \/\n$/,
	);
	assert.doesNotMatch(answers, /GPTBot|Google-Extended/);
});

test("a clear yes to training is written down", () => {
	assert.match(
		robotsText({ training: true }),
		/User-agent: __usage_ai-training\nAllow: \/\n$/,
	);
});
