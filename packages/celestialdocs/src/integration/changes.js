import { execFileSync } from "node:child_process";

/**
 * When each file in a folder last changed, from Git. Empty without Git, and for
 * a copy that has only the newest commits, where every file would seem new.
 *
 * @param {string} root
 * @returns {Map<string, string>} Dates by the path of the file in the folder.
 */
export function lastChanges(root) {
	const git = (/** @type {string[]} */ ...args) =>
		execFileSync("git", ["-c", "core.quotePath=false", ...args], {
			cwd: root,
			encoding: "utf8",
			maxBuffer: 2 ** 28,
			stdio: ["ignore", "pipe", "ignore"],
		});
	/** @type {Map<string, string>} */
	const changes = new Map();
	try {
		if (git("rev-parse", "--is-shallow-repository").trim() !== "false") {
			return changes;
		}
		const log = git("log", "--format=%x00%cI", "--name-only", "--relative");
		for (const commit of log.split("\0").slice(1)) {
			const [date, ...files] = commit.split("\n").filter(Boolean);
			// The newest commit comes first.
			for (const file of files) if (!changes.has(file)) changes.set(file, date);
		}
	} catch {
		// There is no Git, or no commit yet.
	}
	return changes;
}
