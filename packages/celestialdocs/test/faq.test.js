import assert from "node:assert/strict";
import { test } from "node:test";
import { showAnswers } from "../src/lib/faq.ts";

test("questions become headings, and what opens inside an answer stays", () => {
	const html =
		'<details class="faq wide"> <summary>Why?<svg></svg></summary> <div class="faq-answer">A <details><summary>More</summary>B</details></div> </details>';
	assert.equal(
		showAnswers(html),
		'<div class="faq wide"> <h3>Why?<svg></svg></h3> <div class="faq-answer">A <details><summary>More</summary>B</details></div> </div>',
	);
});
