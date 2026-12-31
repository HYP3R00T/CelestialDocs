import type { CelestialConfig } from "celestialdocs/config";

export const home: CelestialConfig["home"] = {
	hero: {
		title: ["Say what it is.", "In two lines."],
		lead: "The most important sentence about your project.",
		text: "Then a little more detail. Change this text in content/home.ts.",
		commands: [
			{
				label: "Install",
				icon: "terminal",
				variants: [
					{ label: "npm", command: "npm install my-project" },
					{ label: "pnpm", command: "pnpm add my-project" },
				],
				note: "Replace this with the first command that people run.",
				link: { label: "Read the docs", href: "/docs" },
			},
		],
	},
	sections: [
		{
			type: "faq",
			eyebrow: "Questions",
			title: "Questions.",
			questions: [
				{
					question: "What does it do?",
					answer: "Answer the first thing that people ask you.",
				},
				{
					question: "Who is it for?",
					answer: "Describe the people who get the most from it.",
				},
			],
		},
		{
			type: "cta",
			title: "Ready to start?",
			text: "Tell people what to do next.",
			primary: { label: "Read the docs", href: "/docs" },
		},
	],
};
