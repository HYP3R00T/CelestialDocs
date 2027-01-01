import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(
	new URL("../bin/create-celestialdocs.js", import.meta.url),
);
const root = mkdtempSync(path.join(tmpdir(), "create-celestialdocs-"));
after(() => rmSync(root, { recursive: true }));

/** @param {string[]} args */
const create = (...args) =>
	spawnSync(process.execPath, [bin, ...args], { cwd: root, encoding: "utf8" });

/** @param {string[]} segments */
const read = (...segments) =>
	readFileSync(path.join(root, ...segments), "utf8");

/** @param {string[]} segments */
const list = (...segments) => readdirSync(path.join(root, ...segments)).sort();

/** @param {Record<string, string>} files */
function existing(files) {
	const folder = mkdtempSync(path.join(root, "app-"));
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
		writeFileSync(path.join(folder, name), text);
	}
	return path.basename(folder);
}

test("package mode creates a project with the website in docs", () => {
	const { status, stderr } = create("my-app", "--mode", "package");
	assert.equal(status, 0, stderr);
	assert.deepEqual(list("my-app"), [".gitignore", "docs", "package.json"]);
	assert.equal(
		read("my-app", ".gitignore"),
		"node_modules/\ndocs/dist/\ndocs/.astro/\ndocs/.env\n",
	);
	assert.deepEqual(list("my-app", "docs"), [
		"celestialdocs.config.ts",
		"content",
		"index.astro",
		"public",
		"tsconfig.json",
	]);
	assert.match(
		read("my-app", "docs/celestialdocs.config.ts"),
		/name: "My app"/,
	);
	const manifest = JSON.parse(read("my-app", "package.json"));
	assert.equal(manifest.name, "my-app");
	assert.equal(manifest.scripts["docs:dev"], "celestialdocs dev docs");
	assert.deepEqual(Object.keys(manifest.devDependencies), ["celestialdocs"]);
});

test("package mode adds to an existing package.json and keeps the rest", () => {
	const app = existing({
		"package.json": `{
  "name": "app",
  "scripts": { "dev": "mine", "docs:build": "mine too" },
  "dependencies": { "left-pad": "1.0.0" }
}
`,
		"docs/notes.md": "Mine",
		".gitignore": "secret",
	});
	const { status, stderr, stdout } = create(app, "--mode", "package");
	assert.equal(status, 0, stderr);
	assert.match(stdout, /already has docs:build/);
	const text = read(app, "package.json");
	assert.match(text, /^ {2}"name": "app"/m);
	const manifest = JSON.parse(text);
	assert.deepEqual(manifest.scripts, {
		dev: "mine",
		"docs:build": "mine too",
		"docs:dev": "celestialdocs dev docs",
		"docs:preview": "celestialdocs preview docs",
	});
	assert.deepEqual(manifest.dependencies, { "left-pad": "1.0.0" });
	assert.equal(read(app, "docs/notes.md"), "Mine");
	assert.equal(
		read(app, ".gitignore"),
		"secret\nnode_modules/\ndocs/dist/\ndocs/.astro/\ndocs/.env\n",
	);
	assert.ok(!existsSync(path.join(root, app, "docs/.gitignore")));
});

test("only what is missing is added to an existing .gitignore", () => {
	const covered = "/node_modules\ndist\n**/.astro/\n.env*\n";
	const all = existing({ "package.json": "{}", ".gitignore": covered });
	assert.equal(create(all, "--mode", "package").status, 0);
	assert.equal(read(all, ".gitignore"), covered);

	// These apply to the root only, or not at all.
	const other = "node_modules/\r\n/dist\r\n# .astro\r\n!.env\r\n";
	const some = existing({ "package.json": "{}", ".gitignore": other });
	assert.equal(create(some, "--mode", "package").status, 0);
	assert.equal(
		read(some, ".gitignore"),
		`${other}docs/dist/\r\ndocs/.astro/\r\ndocs/.env\r\n`,
	);
});

test("source mode writes the website code, without the package", () => {
	const { status, stderr } = create("site", "--mode", "source");
	assert.equal(status, 0, stderr);
	for (const file of [
		"astro.config.mjs",
		"src/pages/index.astro",
		"src/integration/index.js",
		"LICENSE-celestialdocs",
	]) {
		assert.ok(existsSync(path.join(root, "site", file)), file);
	}
	// An ordinary Astro project, so there is no code outside `src`.
	assert.ok(!existsSync(path.join(root, "site", "lib")));
	assert.match(
		read("site", "astro.config.mjs"),
		/mdx\(\), sitemap\(sitemapOptions\)/,
	);
	for (const file of ["celestialdocs.config.ts", "src/pages/index.astro"]) {
		assert.doesNotMatch(read("site", file), /"celestialdocs\//);
	}
	assert.equal(
		read("site", ".gitignore"),
		"node_modules/\ndist/\n.astro/\n.env\n",
	);
	const { dependencies } = JSON.parse(read("site", "package.json"));
	assert.ok(dependencies.astro);
	assert.ok(!Object.keys(dependencies).some((name) => /celestial/.test(name)));
});

test("source mode keeps apart from an existing project", () => {
	const app = existing({ "package.json": "{}" });
	assert.equal(create(app, "--mode", "source").status, 0);
	assert.equal(read(app, "package.json"), "{}");
	assert.ok(JSON.parse(read(app, "docs/package.json")).dependencies.astro);
	assert.equal(
		read(app, ".gitignore"),
		"docs/node_modules/\ndocs/dist/\ndocs/.astro/\ndocs/.env\n",
	);
	assert.ok(!existsSync(path.join(root, app, "docs/.gitignore")));
});

test("nothing is written when a file is in the way", () => {
	const app = existing({ "package.json": "{}", "docs/public/a.txt": "Mine" });
	const { status, stderr } = create(app, "--mode", "package");
	assert.equal(status, 1);
	assert.match(stderr, /already has public/);
	assert.equal(read(app, "package.json"), "{}");
	assert.deepEqual(list(app, "docs"), ["public"]);

	const again = create(app, "--mode", "package", "--into", "website");
	assert.equal(again.status, 0, again.stderr);
	const { scripts } = JSON.parse(read(app, "package.json"));
	assert.equal(scripts["docs:dev"], "celestialdocs dev website");
	assert.ok(existsSync(path.join(root, app, "website/index.astro")));
});

test("wrong or missing arguments stop with an explanation", () => {
	assert.match(create("x", "--mode", "zip").stderr, /Unknown mode "zip"/);
	assert.match(
		create("x", "--mode", "source", "--into", "../y").stderr,
		/folder inside the project/,
	);
	assert.match(create("x").stderr, /both the folder and the mode/);
	assert.ok(!existsSync(path.join(root, "x")));
});
