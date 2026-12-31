import { copy } from "./copy.ts";

// The buttons of code blocks, which `lib/code.js` adds.
for (const button of document.querySelectorAll<HTMLButtonElement>(
	"[data-copy-code]",
)) {
	button.dataset.tip = "";
	const label = button.querySelector("[data-copy-label]");
	const show = (copied: boolean) => {
		button.toggleAttribute("data-copied", copied);
		button.ariaLabel = copied ? "Copied" : "Copy code";
		if (label) label.textContent = copied ? "Copied" : "Copy";
	};
	button.addEventListener("click", async () => {
		const code =
			button.closest("figure")?.querySelector("code")?.textContent ?? "";
		await copy(code.trimEnd());
		show(true);
		setTimeout(() => show(false), 1600);
	});
}

for (const button of document.querySelectorAll<HTMLButtonElement>(
	"[data-wrap-code]",
)) {
	const figure = button.closest("figure");
	const pre = figure?.querySelector("pre");
	if (!figure || !pre) continue;
	button.dataset.tip = "";

	// The button is only there when a line is too long for the block.
	const update = () => {
		if (!pre.clientWidth) return;
		const isLong = figure.hasAttribute("data-unwrapped")
			? pre.scrollWidth > pre.clientWidth
			: [...pre.querySelectorAll<HTMLElement>(".line")].some(
					(line) =>
						line.offsetHeight >
						Number.parseFloat(getComputedStyle(line).lineHeight) * 1.5,
				);
		button.hidden = !isLong;
	};
	new ResizeObserver(update).observe(pre);

	button.addEventListener("click", () => {
		const isUnwrapped = figure.toggleAttribute("data-unwrapped");
		button.ariaLabel = isUnwrapped ? "Wrap lines" : "Don't wrap lines";
	});
}
