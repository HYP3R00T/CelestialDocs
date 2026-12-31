/**
 * The owner and name of a repository, such as "withastro/astro". There is none
 * for addresses outside github.com, which has the only public list of stars.
 *
 * @param {string | undefined} address
 */
export function repositoryOf(address) {
	const [, owner, name] =
		address?.match(
			/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i,
		) ?? [];
	return owner && name ? `${owner}/${name}` : undefined;
}

/**
 * Shortens large numbers, such as 1234 to "1.2k".
 *
 * @param {number} count
 */
export const shorten = (count) =>
	new Intl.NumberFormat("en", {
		notation: "compact",
		maximumFractionDigits: count < 100_000 ? 1 : 0,
	})
		.format(count)
		.toLowerCase();
