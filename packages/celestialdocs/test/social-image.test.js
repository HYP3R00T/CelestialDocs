import assert from "node:assert/strict";
import { test } from "node:test";
import { canDraw, drawSocialImage } from "../src/integration/social-image.js";

const look = {
	name: "Stargazer",
	address: "example.com",
	colors: {
		background: "#000000",
		text: "#ffffff",
		muted: "#888888",
		accent: "#00ff00",
	},
};
/** How many letters a picture has. @param {string} svg */
const letters = (svg) => svg.match(/<path /g)?.length ?? 0;

test("a picture shows the title as shapes, with no text to misread", () => {
	const empty = letters(drawSocialImage({ title: "" }, look));
	const svg = drawSocialImage({ title: "A & <b>" }, look);
	assert.equal(letters(svg) - empty, "A & <b>".length);
	assert.doesNotMatch(svg, /<text|<b>/);
});

test("long titles and descriptions are cut", () => {
	const words = "Night sky ".repeat(80);
	const svg = drawSocialImage({ title: words, description: words }, look);
	assert.ok(letters(svg) < 400);
	drawSocialImage({ title: "x".repeat(300) }, look);
});

test("emoji are left out, and titles in other scripts are noticed", () => {
	assert.ok(canDraw("Größe, Привет, Việt 🚀"));
	assert.ok(!canDraw("星を見る"));
	const plain = drawSocialImage({ title: "Launch" }, look);
	assert.equal(drawSocialImage({ title: "Launch 🚀" }, look), plain);
	assert.equal(
		drawSocialImage({ title: "星を見る", description: "Hi" }, look),
		drawSocialImage({ title: "Stargazer" }, look),
	);
});
