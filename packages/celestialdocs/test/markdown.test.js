import assert from "node:assert/strict";
import { test } from "node:test";
import { withoutComponents } from "../src/lib/markdown.ts";

test("every tab is in the copy, with its name", () => {
	const page = `Install it.

<Tabs group="package-manager">
	<Tab label="npm">

	\`\`\`sh
	npm install a
	\`\`\`

	</Tab>
	<Tab label="pnpm" icon="box">Use pnpm.</Tab>
</Tabs>

Done.`;
	assert.equal(
		withoutComponents(page),
		`Install it.

**npm**

\`\`\`sh
npm install a
\`\`\`

**pnpm**

Use pnpm.

Done.`,
	);
});

test("a callout says what kind it is, also in a step", () => {
	assert.equal(
		withoutComponents(
			'<Callout type="danger" title="No way back">\n\nIt deletes:\n\n- all\n\n</Callout>',
		),
		"> **Danger: No way back**\n>\n> It deletes:\n>\n> - all",
	);
	assert.equal(
		withoutComponents(
			"<Steps>\n\n1. Go.\n\n    <Callout>\n    \tLook up.\n    </Callout>\n\n2. Stop.\n\n</Steps>",
		),
		"1. Go.\n\n    > **Note**\n    >\n    > Look up.\n\n2. Stop.",
	);
});

test("cards, badges and file trees become text", () => {
	assert.equal(
		withoutComponents(
			'<CardGrid>\n\t<Card title="A" href="/docs/a" icon="star">\n\t\tFirst.\n\t</Card>\n\t<Card title="B">Second.</Card>\n</CardGrid>',
		),
		"- [A](/docs/a): First.\n- **B**: Second.",
	);
	assert.equal(
		withoutComponents('## Alerts <Badge type="tip">New</Badge>\n'),
		"## Alerts (New)\n",
	);
	assert.equal(
		withoutComponents("<FileTree>\n\n- a/\n  - **b.ts** Here\n\n</FileTree>"),
		"- a/\n  - **b.ts** Here",
	);
});

test("components in code stay as they are", () => {
	const page =
		"Write `<Badge>New</Badge>`.\n\n```mdx\n<Callout>\n\tHi.\n</Callout>\n```";
	assert.equal(withoutComponents(page), page);
});

test("other components leave only their text", () => {
	assert.equal(
		withoutComponents(
			'Before.\n\n<Price amount="$5" />\n\n<Fancy look={{ a: { b: 1 } }}>\n\nInside.\n\n</Fancy>\n\nAfter.',
		).replace(/\n{2,}/g, "\n\n"),
		"Before.\n\nInside.\n\nAfter.",
	);
	assert.match(
		withoutComponents('<Drawing label="A map of the sky" />'),
		/^\*A map of the sky\*/,
	);
});
