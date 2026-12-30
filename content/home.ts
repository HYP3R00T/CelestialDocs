import type { CelestialConfig } from "celestialdocs/config";

const example = `---
title: Quickstart
description: Publish your first page.
icon: rocket
---

## Install

Run one command to get a website.

\`\`\`sh title="Terminal"
pnpm install
\`\`\`

<Callout type="tip">
	Every page is also available as Markdown.
</Callout>`;

export const home: CelestialConfig["home"] = {
	hero: {
		badge: {
			tag: "Built on Astro",
			label: "See how it fits together",
			href: "/docs/project-structure",
		},
		title: ["Write the docs.", "Skip the setup."],
		lead: "A landing page and documentation, ready from the start.",
		text: "Bring your Markdown and one config file. CelestialDocs turns them into a fast website that is easy to read.",
		commands: [
			{
				label: "Develop",
				icon: "terminal",
				variants: [
					{ label: "pnpm", command: "pnpm dev" },
					{ label: "npm", command: "npm run dev" },
					{ label: "yarn", command: "yarn dev" },
				],
				note: "Opens on localhost:4321 and updates as you type.",
				link: { label: "Quickstart", href: "/docs/quickstart" },
			},
			{
				label: "Build",
				icon: "package",
				variants: [
					{ label: "pnpm", command: "pnpm build" },
					{ label: "npm", command: "npm run build" },
					{ label: "yarn", command: "yarn build" },
				],
				note: "Writes plain files to dist, ready for any static host.",
				link: { label: "Commands", href: "/docs/reference/cli" },
			},
			{
				label: "Preview",
				icon: "play",
				variants: [
					{ label: "pnpm", command: "pnpm preview" },
					{ label: "npm", command: "npm run preview" },
					{ label: "yarn", command: "yarn preview" },
				],
				note: "Serves the built website, so you can check it before you publish.",
				link: { label: "Commands", href: "/docs/reference/cli" },
			},
		],
	},
	sections: [
		{
			type: "cards",
			eyebrow: "What you get",
			title: "The whole website.",
			text: "The pages people land on and the pages they come back to, in one design.",
			cards: [
				{
					icon: "folder",
					title: "Your content",
					tag: "Markdown",
					text: "Keep your writing in a plain folder. It stays separate from the website code, so you can move it, review it or edit it anywhere.",
					visual: {
						type: "terminal",
						command: "tree my-docs",
						lines: [
							{ text: "celestialdocs.config.ts", detail: "settings" },
							{ text: "content/" },
							{ text: "home.ts", detail: "landing page", depth: 1 },
							{ text: "docs/", depth: 1 },
							{ text: "index.mdx", depth: 2 },
							{ text: "quickstart.mdx", depth: 2 },
							{ text: "writing/", depth: 2 },
							{ text: "public/", detail: "images and icons" },
						],
					},
				},
				{
					icon: "layers",
					title: "Everything around it",
					tag: "Automatic",
					text: "Write one page and the rest follows: its address, its place in search, a table of contents and links to the pages before and after.",
					visual: {
						type: "flow",
						from: "quickstart.mdx",
						steps: [
							{ name: "/docs/quickstart", detail: "page" },
							{ name: "search.json", detail: "search" },
							{ name: "On this page", detail: "headings" },
							{ name: "quickstart.md", detail: "Markdown copy" },
							{ name: "sitemap", detail: "search engines" },
						],
						result: "One file in. A complete page out.",
					},
				},
				{
					icon: "palette",
					title: "Your brand",
					tag: "One file",
					text: "Set the name, logo, colors, navigation and landing page in one typed config file. Your editor suggests each option as you write.",
					visual: {
						type: "table",
						rows: [
							{ key: "Name", value: "CelestialDocs" },
							{ key: "Logo", value: "/logo.svg" },
							{ key: "Accent", value: "#0f7a55" },
							{ key: "Themes", value: "light, dark" },
						],
						message: "This website is set up from the same file.",
					},
				},
			],
		},
		{
			type: "stats",
			eyebrow: "Numbers",
			title: "Small on purpose.",
			stats: [
				{
					value: "0",
					label: "UI frameworks in the browser",
					detail: "Pages are HTML with a few small scripts",
				},
				{
					value: "1",
					label: "Config file",
					detail: "Checked by TypeScript as you write",
				},
				{
					value: "2",
					label: "Themes",
					detail: "Light and dark, from the system setting",
				},
				{
					value: "7",
					label: "Landing page sections",
					detail: "Use them in any order",
				},
				{
					value: "4",
					label: "Components for pages",
					detail: "Callout, Steps, Card and CardGrid",
				},
				{
					value: "19",
					label: "Icons",
					detail: "For the sidebar, cards and landing page",
				},
			],
		},
		{
			type: "diagram",
			eyebrow: "How it works",
			title: "Your words here. The website there.",
			text: "One package. Any content.",
			paragraphs: [
				"A documentation website needs a layout, navigation, search and dark mode before it needs a single word from you.",
				"CelestialDocs keeps all of that in one package. Your project holds only what is yours.",
				"Underneath is Astro, the web framework that turns each page into plain HTML.",
			],
			conclusion:
				"Update the package and the website improves. Your content stays exactly where it was.",
			hub: { label: "celestialdocs", detail: "built on Astro" },
			nodes: [
				{ label: "Landing page", detail: "home.ts" },
				{ label: "Pages", detail: "MDX files" },
				{ label: "Sidebar", detail: "config" },
				{ label: "Search", detail: "built in" },
				{ label: "Themes", detail: "light, dark" },
				{ label: "Components", detail: "for MDX" },
				{ label: "Code blocks", detail: "highlighted" },
				{ label: "Markdown copies", detail: "for AI tools" },
			],
		},
		{
			type: "walkthrough",
			eyebrow: "Walkthrough",
			title: "Watch a page take shape.",
			text: "Follow one file from its first line to a finished page.",
			caption: "Write a quickstart",
			file: "content/docs/quickstart.mdx",
			language: "mdx",
			code: example,
			steps: [
				{
					title: "Name the page",
					text: "The title and description appear on the page, in search and in link previews.",
					lines: [1, 5],
				},
				{
					title: "Add a heading",
					text: "It joins the table of contents and gets its own link.",
					lines: [7, 9],
				},
				{
					title: "Show some code",
					text: "It gets highlighting for both themes, a title and a copy button.",
					lines: [11, 13],
				},
				{
					title: "Use a component",
					text: "Callouts, steps and cards work in any page. There is nothing to import.",
					lines: [15, 17],
				},
			],
		},
		{
			type: "tour",
			eyebrow: "The tour",
			title: "One page at a time.",
			text: "Four things you do with a documentation website, and what each one takes.",
			chapters: [
				{
					name: "Write",
					title: "Start with a file.",
					text: "Create an MDX file and give it a title. It has an address as soon as you save it, and the browser shows it without a restart.",
					visual: {
						type: "page",
						sidebar: ["Welcome", "Quickstart", "Pages", "Components"],
						current: 1,
						text: "Run the website on your computer and change your first page.",
					},
				},
				{
					name: "Organize",
					title: "Put it in its place.",
					text: "List your pages in the order people should read them. The sidebar and the previous and next links follow that order.",
					visual: {
						type: "terminal",
						command: "tree content/docs",
						lines: [
							{ text: "index.mdx", detail: "Welcome" },
							{ text: "quickstart.mdx", detail: "Quickstart" },
							{ text: "writing/", detail: "a group in the sidebar" },
							{ text: "pages.mdx", detail: "Pages", depth: 1 },
							{ text: "components.mdx", detail: "Components", depth: 1 },
						],
					},
				},
				{
					name: "Find",
					title: "Let people search.",
					text: "Titles, headings and text are all searchable from the keyboard. There is no account to create and no service to connect.",
					visual: {
						type: "search",
						query: "sidebar",
						results: [
							{
								title: "Pages",
								detail: "Add a page, describe it and place it in the sidebar",
							},
							{
								title: "Configuration",
								detail: "Documentation sections and their sidebars",
							},
							{
								title: "Project structure",
								detail: "Name, navigation, sidebar, colors and other settings",
							},
						],
					},
				},
				{
					name: "Style",
					title: "Day and night.",
					text: "Both themes are ready, including the code. Add your logo and an accent color, and the whole website follows.",
					visual: {
						type: "page",
						sidebar: ["Logo", "Accent color", "Light and dark"],
						current: 2,
						text: "The website follows the visitor's system setting.",
						bothThemes: true,
					},
				},
			],
		},
		{
			type: "faq",
			eyebrow: "Questions",
			title: "Questions.",
			text: "The short answers. The docs have the long ones.",
			questions: [
				{
					question: "What is CelestialDocs?",
					answer:
						"A package that gives you a landing page and a documentation website. You supply the content and one config file.",
				},
				{
					question: "How does it relate to Astro?",
					answer:
						"CelestialDocs is built on Astro, which renders the pages and runs the development server. It is an independent project and is not made or endorsed by the Astro team.",
				},
				{
					question: "Do I need to know Astro?",
					answer:
						"No. Writing pages takes Markdown, and the settings are in one config file.",
				},
				{
					question: "Where can I host it?",
					answer:
						"Anywhere that serves static files, at the root of a domain. The build creates plain HTML, CSS and JavaScript.",
				},
				{
					question: "What is the license?",
					answer: "MIT. You can use it in personal and commercial projects.",
				},
			],
		},
		{
			type: "cta",
			title: "Start with one page.",
			text: "The rest of the website is already here.",
			primary: { label: "Read the docs", href: "/docs" },
			secondary: {
				label: "View GitHub",
				href: "https://github.com/HYP3R00T/CelestialDocs",
			},
		},
	],
};
