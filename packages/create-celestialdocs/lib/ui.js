// The look of the setup command. The moon of the logo gives the one color. A
// half moon marks the open question, and a full moon an answered one.
import { setTimeout as wait } from "node:timers/promises";
import { stripVTControlCharacters } from "node:util";
import { ConfirmPrompt, SelectPrompt, TextPrompt } from "@clack/core";

const out = process.stdout;
const depth = out.isTTY ? out.getColorDepth() : 1;
const canMove = Boolean(
	out.isTTY && !process.env.CI && !process.env.ACCESSIBLE,
);

/** @param {string} open @param {string} close */
const style = (open, close) => (/** @type {string} */ text) =>
	depth > 1 && text ? `\x1b[${open}m${text}\x1b[${close}m` : text;

/** @param {string} rgb @param {number} basic A color for terminals with only 16. */
const color = (rgb, basic) =>
	style(depth >= 24 ? `38;2;${rgb}` : `${basic}`, "39");

// Each color is readable on both light and dark backgrounds.
export const mint = color("34;148;108", 32);
const amber = color("178;116;22", 33);
const red = color("208;74;74", 31);
export const bold = style("1", "22");
export const dim = style("2", "22");

const moon = { new: "○", waxing: "◑", full: "●", waning: "◐" };
const labelWidth = 10;
const indent = "     ";

const width = () => out.columns || 80;

/** The logo: a page with two lines of text (#), and a moon at its corner (o). */
const logo = [
	".####..ooo.",
	"#####.ooooo",
	"#####.ooooo",
	"#####.ooooo",
	"######.ooo.",
	"#######....",
	"##.....##..",
	"#########..",
	"##...####..",
	".#######...",
];

/** The light on the moon, from its top row to its bottom row. */
const moonlight = [
	"132;226;192",
	"108;211;173",
	"84;192;151",
	"58;170;129",
	"34;148;108",
];

/** The sky beside the logo: its row, its column, and the star. */
const stars = [
	{ row: 0, column: 17, star: "·" },
	{ row: 0, column: 29, star: "✦" },
	{ row: 4, column: 7, star: "✦" },
	{ row: 4, column: 24, star: "·" },
];

/**
 * Draws the logo with two pixels in each character.
 *
 * @param {number} lit How many columns of the moon are lit, from 0 to 5.
 */
function drawLogo(lit) {
	const at = (/** @type {number} */ x, /** @type {number} */ y) => {
		const pixel = logo[y][x];
		return pixel === "o" && x < logo[y].length - lit ? "." : pixel;
	};
	const lines = [];
	for (let y = 0; y < logo.length; y += 2) {
		let line = "";
		for (let x = 0; x < logo[y].length; x++) {
			const top = at(x, y);
			const bottom = at(x, y + 1);
			const block =
				top !== "." && bottom !== "."
					? "█"
					: top !== "."
						? "▀"
						: bottom !== "."
							? "▄"
							: " ";
			if (top !== "o" && bottom !== "o") line += block;
			else if (depth < 24) line += mint(block);
			else if (block === "█") {
				line += `\x1b[38;2;${moonlight[y]};48;2;${moonlight[y + 1]}m▀\x1b[39;49m`;
			} else {
				const light = moonlight[top === "o" ? y : y + 1];
				line += `\x1b[38;2;${light}m${block}\x1b[39m`;
			}
		}
		lines.push(line);
	}
	return lines;
}

/** @param {string} version */
export async function showHeader(version) {
	const name = `${bold("CelestialDocs")} ${dim(version)}`;
	if (width() < 50) {
		out.write(`\n  ${mint(moon.full)}  ${name}\n\n`);
		return;
	}

	const text = ["", name, dim("Write the docs. Skip the setup."), "", ""];
	const clear = canMove ? "\x1b[K" : "";
	const frame = (/** @type {number} */ lit) => {
		const lines = drawLogo(lit).map((line, row) => {
			let sky = "";
			let column = 0;
			// The stars come out as the moon does.
			for (const [index, star] of stars.entries()) {
				if (star.row !== row || index >= lit) continue;
				sky += " ".repeat(star.column - column);
				sky += star.star === "·" ? dim(star.star) : mint(star.star);
				column = star.column + 1;
			}
			return `  ${`${line}  ${text[row] || sky}`.trimEnd()}${clear}`;
		});
		return `${lines.join("\n")}\n`;
	};

	out.write("\n");
	if (canMove) {
		out.write("\x1b[?25l");
		for (let lit = 0; lit < 5; lit++) {
			out.write(`${frame(lit)}\x1b[${logo.length / 2}A`);
			await wait(80);
		}
		out.write("\x1b[?25h");
	}
	out.write(`${frame(5)}\n`);
}

/**
 * A line of the summary that the answers build up.
 *
 * @param {string} label
 * @param {string} answer
 */
const summary = (label, answer) =>
	`  ${mint(moon.full)}  ${dim(label.padEnd(labelWidth))}${answer}`;

/** @param {string} label @param {string} answer */
export function showAnswer(label, answer) {
	out.write(`${summary(label, answer)}\n`);
}

const stopped = (/** @type {string} */ label) =>
	`  ${dim(moon.new)}  ${dim(label)}`;

/** @param {string} question @param {string[]} lines */
const active = (question, lines) =>
	[
		"",
		`  ${mint(moon.waxing)}  ${bold(wrap(question))}`,
		"",
		...lines.map((line) => (line ? `${indent}${line}` : "")),
		"",
	].join("\n");

/**
 * @typedef {object} Question
 * @property {string} label A word for the answer in the summary.
 * @property {string} question
 */

/**
 * @param {Question & { suggested: string, placeholder?: string, hint: string, show?: (value: string) => string, validate?: (value: string) => string | undefined }} options
 */
export function askText({
	label,
	question,
	suggested,
	placeholder = suggested,
	hint,
	show,
	validate,
}) {
	return ask(
		new TextPrompt({
			defaultValue: suggested,
			validate: (value) => (value ? validate?.(value) : undefined),
			render() {
				if (this.state === "submit") {
					const value = this.value ?? suggested;
					return summary(label, show?.(value) ?? value);
				}
				if (this.state === "cancel") return stopped(label);
				const typed = this.userInput
					? this.userInputWithCursor
					: `${style("7", "27")(placeholder[0])}${dim(placeholder.slice(1))}`;
				return active(question, [
					`${mint("❯")} ${typed}`,
					"",
					this.state === "error" ? amber(wrap(this.error)) : dim(wrap(hint)),
				]);
			},
		}),
	);
}

/**
 * @template {string} T
 * @param {Question & { options: { value: T, label: string, hint: string }[] }} options
 */
export function askChoice({ label, question, options }) {
	const longest = Math.max(...options.map((option) => option.label.length));
	const longestHint = Math.max(...options.map((option) => option.hint.length));
	const hasRoom = indent.length + 5 + longest + longestHint < width();
	return ask(
		new SelectPrompt({
			options,
			render() {
				const current = options[this.cursor];
				if (this.state === "submit") return summary(label, current.label);
				if (this.state === "cancel") return stopped(label);
				return active(question, [
					...options.flatMap((option) => {
						const isCurrent = option === current;
						const name = option.label.padEnd(longest);
						const line = isCurrent
							? `${mint("❯")} ${bold(name)}`
							: `  ${dim(name)}`;
						if (hasRoom) return `${line}   ${dim(option.hint)}`;
						return isCurrent ? [line, `  ${dim(option.hint)}`] : line;
					}),
					"",
					dim("↑↓ to choose, Enter to confirm"),
				]);
			},
		}),
	);
}

/**
 * @param {Question & { yes: string, no: string }} options `yes` and `no` are for the summary.
 */
export function askYesNo({ label, question, yes, no }) {
	return ask(
		new ConfirmPrompt({
			active: "Yes",
			inactive: "No",
			initialValue: true,
			render() {
				if (this.state === "submit") {
					return summary(label, this.value ? yes : no);
				}
				if (this.state === "cancel") return stopped(label);
				const option = (
					/** @type {string} */ name,
					/** @type {boolean} */ isOn,
				) => (isOn ? `${mint("❯")} ${bold(name)}` : `  ${dim(name)}`);
				return active(question, [
					`${option("Yes", Boolean(this.value))}   ${option("No", !this.value)}`,
					"",
					dim("←→ to choose, Enter to confirm"),
				]);
			},
		}),
	);
}

/**
 * Waits for an answer, and ends the command if the person cancels.
 *
 * @template T
 * @param {{ prompt: () => Promise<T> }} question
 * @returns {Promise<Exclude<T, symbol | undefined>>}
 */
async function ask(question) {
	const answer = await question.prompt();
	if (typeof answer === "symbol" || answer === undefined) {
		out.write(`\n${indent}Nothing was changed.\n\n`);
		process.exit(1);
	}
	return /** @type {Exclude<T, symbol | undefined>} */ (answer);
}

/** @param {string} text */
export function warn(text) {
	out.write(`\n  ${amber("!")}  ${wrap(text)}\n`);
}

/**
 * Shows the moon going through its phases until the work is done.
 *
 * @template T
 * @param {string} text
 * @param {Promise<T>} work
 */
export async function whileWorking(text, work) {
	if (!canMove) {
		out.write(`\n  ${mint(moon.waxing)}  ${text}\n`);
		return work;
	}
	const cycle = Object.values(moon);
	const started = Date.now();
	let step = 0;
	const draw = () => {
		const seconds = Math.floor((Date.now() - started) / 1000);
		const time = seconds > 2 ? dim(`  ${seconds}s`) : "";
		out.write(
			`\r\x1b[2K  ${mint(cycle[step++ % cycle.length])}  ${text}${time}`,
		);
	};
	const stop = () => {
		clearInterval(timer);
		out.write("\r\x1b[2K\x1b[1A\x1b[?25h");
	};
	const interrupt = () => {
		stop();
		out.write(`\n${indent}Stopped. The website's files are in place.\n\n`);
		process.exit(130);
	};
	out.write("\n\x1b[?25l");
	draw();
	const timer = setInterval(draw, 180);
	process.once("SIGINT", interrupt);
	try {
		return await work;
	} finally {
		process.off("SIGINT", interrupt);
		stop();
	}
}

/** @param {string} text @param {string} details */
export function showFailure(text, details) {
	const lines = stripVTControlCharacters(details)
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean)
		.slice(-12);
	out.write(`\n  ${red("✕")}  ${bold(text)}\n\n`);
	out.write(
		`${lines.map((line) => dim(`${indent}${wrap(line)}`)).join("\n")}\n`,
	);
}

/**
 * The last thing on screen: a title, and labeled lines below it.
 *
 * @param {string} title
 * @param {{ label: string, lines: string[] }[]} groups
 */
export function showEnd(title, groups) {
	const longest = Math.max(
		...groups.flatMap(({ lines }) =>
			lines.map((line) => stripVTControlCharacters(line).length),
		),
	);
	const hasRoom = indent.length + labelWidth + longest < width();
	const body = groups.flatMap(({ label, lines }) => {
		if (!hasRoom) {
			return [dim(label), ...lines].map((line) => `${indent}${line}`);
		}
		return lines.map(
			(line, index) =>
				`${indent}${dim((index ? "" : label).padEnd(labelWidth))}${line}`,
		);
	});
	out.write(`\n  ${mint("✦")}  ${bold(title)}\n\n${body.join("\n")}\n\n`);
}

/** Breaks text between words, in line with the text above. @param {string} text */
function wrap(text) {
	const room = Math.min(width(), 88) - indent.length - 1;
	const lines = [""];
	for (const word of text.split(" ")) {
		const line = lines[lines.length - 1];
		if (line && line.length + word.length + 1 > room) lines.push(word);
		else lines[lines.length - 1] = line ? `${line} ${word}` : word;
	}
	return lines.join(`\n${indent}`);
}
