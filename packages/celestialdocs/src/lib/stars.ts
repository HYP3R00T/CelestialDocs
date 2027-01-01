import config from "virtual:celestialdocs/config";
import { repositoryOf } from "../integration/github.js";

/** The repository whose stars the website shows, if it shows any. */
export const repository = config.stars
	? repositoryOf(config.github)
	: undefined;

interface Stars {
	count: number;
	/** When GitHub gave this number. */
	at: number;
}

const memory = globalThis as {
	celestialdocsStars?: Map<string, Promise<Stars | undefined>>;
};

async function ask(name: string): Promise<Stars | undefined> {
	try {
		const response = await fetch(`https://api.github.com/repos/${name}`, {
			headers: {
				accept: "application/vnd.github+json",
				"user-agent": "celestialdocs",
			},
			signal: AbortSignal.timeout(3000),
		});
		if (!response.ok) return;
		const { stargazers_count: count } = await response.json();
		return typeof count === "number" ? { count, at: Date.now() } : undefined;
	} catch {
		// Offline, too slow or over the limit. The reader's browser asks again.
		return;
	}
}

/** The stars at the time of the build. All pages share one request to GitHub. */
export function starsNow() {
	if (!repository) return;
	memory.celestialdocsStars ??= new Map();
	const known = memory.celestialdocsStars.get(repository) ?? ask(repository);
	memory.celestialdocsStars.set(repository, known);
	return known;
}
