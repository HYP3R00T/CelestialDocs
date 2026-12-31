import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { packageManager, planProject, version } from "./create.js";
import * as ui from "./ui.js";

/** @typedef {import("./create.js").Mode} Mode */

/** @param {string} command */
const usage = (command) => `Usage: ${command} [folder] [options]

Adds a CelestialDocs website to a project. Without a package.json in the folder,
it creates a new project there. Asks for anything that you leave out.

Options:
  --mode package   Your content and one config file. The website stays in the
                   celestialdocs package, which you update like any other.
  --mode source    The same, with the full source code of the website. You
                   change and maintain it yourself.
  --into <folder>  Folder in the project for the website (default: docs)
  --install        Install the dependencies. Use --no-install to skip it.
  --help           Show this message`;

/**
 * Asks for what the arguments leave out, and creates the project.
 *
 * @param {string[]} args
 * @param {string} command How this was started, for the help text.
 */
export async function run(args, command) {
	try {
		await create(args, command);
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
}

/**
 * @param {string[]} args
 * @param {string} command
 */
async function create(args, command) {
	const { values, positionals } = parseArgs({
		args,
		allowPositionals: true,
		allowNegative: true,
		options: {
			mode: { type: "string" },
			into: { type: "string" },
			install: { type: "boolean" },
			help: { type: "boolean", default: false },
		},
	});

	if (values.help) {
		console.log(usage(command));
		return;
	}
	if (positionals.length > 1) {
		throw new Error(
			`Expected one folder, but got ${positionals.length}: ${positionals.join(", ")}.`,
		);
	}
	if (values.mode !== undefined && !isMode(values.mode)) {
		throw new Error(
			`Unknown mode "${values.mode}". Use "package" or "source".`,
		);
	}
	const problem = values.into !== undefined && checkFolder(values.into);
	if (problem) throw new Error(`--into: ${problem}`);

	const canAsk = Boolean(process.stdin.isTTY && process.stdout.isTTY);
	if (!canAsk && (positionals.length === 0 || !values.mode)) {
		throw new Error(
			`Without a terminal to ask in, give both the folder and the mode.\n\n${usage(command)}`,
		);
	}

	await ui.showHeader(version);

	const [folder] = positionals;
	const project = path.resolve(folder ?? (await askProject()));
	if (folder !== undefined) ui.showAnswer("Project", describe(folder));
	const mode = values.mode ?? (await askMode());
	if (values.mode) {
		ui.showAnswer("Mode", mode === "source" ? "Source" : "Package");
	}
	const plan = await choosePlace({ project, mode, into: values.into }, canAsk);

	const { site, isExisting, keptScripts } = plan;
	const isSource = mode === "source";
	const workplace = isSource ? site : project;
	const manager = packageManager(project);
	// Without this, pnpm installs the workspace around the website instead.
	const isInWorkspace =
		manager === "pnpm" &&
		site !== project &&
		isSource &&
		existsSync(path.join(project, "pnpm-workspace.yaml"));
	const install = ["install", ...(isInWorkspace ? ["--ignore-workspace"] : [])];
	const wantsInstall =
		values.install ?? (canAsk && (await askInstall(manager)));

	// Every question comes first, so that stopping leaves nothing behind.
	plan.write();

	const own = path.relative(project, site);
	if (keptScripts.length > 0) {
		ui.warn(
			`Your package.json already has ${keptScripts.join(", ")}, so those stay as they are. Run "celestialdocs dev ${own}" from a script with another name.`,
		);
	}
	const hasTypes = existsSync(path.join(project, "tsconfig.json"));
	if (isSource && isExisting && hasTypes) {
		ui.warn(`Exclude "${own}" in your tsconfig.json. The website has its own.`);
	}

	let isInstalled = false;
	if (wantsInstall) {
		const work = runInstall(manager, install, workplace);
		const result = await ui.whileWorking(`Installing with ${manager}`, work);
		isInstalled = result.isDone;
		if (!isInstalled) {
			ui.showFailure(
				"The install failed, but your files are in place.",
				result.output,
			);
			process.exitCode = 1;
		}
	}

	const enter = path.relative(process.cwd(), workplace);
	const runner = manager === "deno" ? "task" : "run";
	const start = [
		...(enter ? [`cd ${quote(enter)}`] : []),
		...(isInstalled ? [] : [`${manager} ${install.join(" ")}`]),
		`${manager} ${runner} ${isSource ? "dev" : "docs:dev"}`,
	];
	const inSite = (/** @type {string} */ name) =>
		path.join(path.relative(process.cwd(), site), name);
	ui.showEnd(isInstalled ? "Your docs are ready" : "Your docs are in place", [
		{ label: "Start", lines: start.map(ui.mint) },
		{ label: "Write", lines: [inSite("content")] },
		{
			label: "Home page",
			lines: [inSite(isSource ? "src/pages/index.astro" : "pages/index.astro")],
		},
		{ label: "Settings", lines: [inSite("celestialdocs.config.ts")] },
		...(isSource ? [{ label: "Code", lines: [inSite("src")] }] : []),
	]);
}

/** @param {string} folder */
const describe = (folder) =>
	path.resolve(folder) === process.cwd() ? "This folder" : folder;

function askProject() {
	// Suggest this folder if it is a project, or empty and ready to be one.
	const isHere = existsSync("package.json") || readdirSync(".").length === 0;
	return ui.askText({
		label: "Project",
		question: "Which folder is your project in?",
		suggested: isHere ? "." : "my-docs",
		placeholder: isHere ? "this folder" : "my-docs",
		hint: isHere
			? "Press Enter for this folder, or type another one"
			: "Press Enter for a new folder with this name, or type another one",
		show: describe,
	});
}

function askMode() {
	return ui.askChoice({
		label: "Mode",
		question: "How do you want to use CelestialDocs?",
		options: [
			{
				value: /** @type {Mode} */ ("package"),
				label: "Package",
				hint: "Your content and one config file",
			},
			{
				value: /** @type {Mode} */ ("source"),
				label: "Source",
				hint: "The full website code, yours to change",
			},
		],
	});
}

/**
 * Settles where in the project the website goes. Source code in an existing
 * project gets asked about, and so does any folder that has files in the way.
 *
 * @param {Parameters<typeof planProject>[0]} options
 * @param {boolean} canAsk
 */
async function choosePlace(options, canAsk) {
	let plan = planProject(options);

	if (options.mode === "source" && plan.isExisting && !options.into && canAsk) {
		plan = planProject({
			...options,
			into: await askFolder("Which folder should the website code go in?"),
		});
	}

	while (plan.conflicts.length > 0) {
		const { site, conflicts } = plan;
		const found = `${path.relative(process.cwd(), site) || "This folder"} already has ${conflicts.join(", ")}`;
		if (!canAsk) {
			throw new Error(
				`${found}, so nothing was changed. Use --into to choose another folder.`,
			);
		}
		ui.warn(`${found}. Your files stay as they are.`);
		plan = planProject({
			...options,
			into: await askFolder(
				"Which folder should the website go in instead?",
				"website",
			),
		});
	}
	return plan;
}

/** @param {string} question @param {string} suggested */
const askFolder = (question, suggested = "docs") =>
	ui.askText({
		label: "Folder",
		question,
		suggested,
		hint: `Press Enter for ${suggested}, or type another one`,
		validate: checkFolder,
	});

/** @param {string} manager */
const askInstall = (manager) =>
	ui.askYesNo({
		label: "Install",
		question: `Install the dependencies with ${manager} now?`,
		yes: `With ${manager}`,
		no: "Later",
	});

/**
 * @param {string} manager
 * @param {string[]} args
 * @param {string} directory
 * @returns {Promise<{ isDone: boolean, output: string }>}
 */
function runInstall(manager, args, directory) {
	return new Promise((resolve) => {
		let output = "";
		// On Windows, package managers are scripts that only a shell can start.
		const child = spawn([manager, ...args].join(" "), {
			cwd: directory,
			shell: true,
			stdio: ["ignore", "pipe", "pipe"],
		});
		for (const stream of [child.stdout, child.stderr]) {
			stream.on("data", (text) => {
				output += text;
			});
		}
		child.on("error", ({ message }) =>
			resolve({ isDone: false, output: message }),
		);
		child.on("close", (code) => resolve({ isDone: code === 0, output }));
	});
}

/** @param {string} value */
function checkFolder(value) {
	const isPlain = /^[\w.-]+(\/[\w.-]+)*$/.test(value);
	if (isPlain && !value.split("/").some((name) => /^\.+$/.test(name))) return;
	return "Use a folder inside the project, with only letters, numbers, dots, dashes and underscores.";
}

/** @param {string} value @returns {value is Mode} */
const isMode = (value) => value === "package" || value === "source";

/** @param {string} value */
const quote = (value) => (/\s/.test(value) ? `"${value}"` : value);
