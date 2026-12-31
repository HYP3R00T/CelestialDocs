/**
 * Copies text. Browsers offer the clipboard only on HTTPS and localhost, so a
 * phone that opens the dev server by its network address needs the older way.
 */
export async function copy(text: string) {
	if (navigator.clipboard) return navigator.clipboard.writeText(text);

	const field = document.createElement("textarea");
	field.value = text;
	field.readOnly = true;
	field.style.cssText = "position: fixed; top: 0; opacity: 0; font-size: 16px";
	document.body.append(field);
	field.select();
	const copied = document.execCommand("copy");
	field.remove();
	if (!copied) throw new Error("The browser didn't allow copying.");
}
