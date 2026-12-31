/**
 * How many letters to add, remove, replace or swap to get from `a` to `b`.
 *
 * @param {string} a
 * @param {string} b
 */
export function distance(a, b) {
	const rows = [Array.from({ length: b.length + 1 }, (_, at) => at)];
	for (let i = 1; i <= a.length; i++) {
		rows[i] = [i];
		for (let j = 1; j <= b.length; j++) {
			rows[i][j] = Math.min(
				rows[i - 1][j] + 1,
				rows[i][j - 1] + 1,
				rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
				i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
					? rows[i - 2][j - 2] + 1
					: Number.POSITIVE_INFINITY,
			);
		}
	}
	return rows[a.length][b.length];
}
