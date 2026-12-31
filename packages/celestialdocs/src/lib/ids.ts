const counts = new WeakMap<Request, number>();

/** An id that no other call for the same page returns, such as "commands-1". */
export function uniqueId(request: Request, prefix: string) {
	const count = (counts.get(request) ?? 0) + 1;
	counts.set(request, count);
	return `${prefix}-${count}`;
}
