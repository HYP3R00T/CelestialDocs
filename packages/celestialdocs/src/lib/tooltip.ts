/**
 * One tooltip for the whole page, for elements with `data-tip`. Its text is the
 * attribute's value, or the element's `aria-label` when the value is empty.
 * `data-side` is the preferred side: "top", "right", "bottom" or "left".
 */
const gap = 8;
type Side = "top" | "right" | "bottom" | "left";
const opposite: Record<Side, Side> = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left",
};

const tip = document.createElement("div");
tip.className = "tooltip";
tip.popover = "manual";
// Screen readers already get the same words from the element itself.
tip.ariaHidden = "true";
document.body.append(tip);

let target: HTMLElement | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let hiddenAt = 0;

function textOf(element: HTMLElement) {
	if (element.dataset.tip) return element.dataset.tip;
	// A button whose label is already visible doesn't need to repeat it.
	// biome-ignore lint/performance/useDomNodeTextContent: skips text that CSS hides.
	return element.innerText.trim() ? "" : (element.ariaLabel ?? "");
}

function place(element: HTMLElement) {
	const box = element.getBoundingClientRect();
	const { offsetWidth: width, offsetHeight: height } = tip;
	const room = {
		top: box.top - height,
		bottom: innerHeight - box.bottom - height,
		left: box.left - width,
		right: innerWidth - box.right - width,
	};
	const wanted = (element.dataset.side as Side | undefined) ?? "top";
	const sides: Side[] = [wanted, opposite[wanted], "bottom", "top"];
	const side = sides.find((item) => room[item] >= gap * 2) ?? wanted;

	const isBeside = side === "left" || side === "right";
	const x = isBeside
		? side === "right"
			? box.right + gap
			: box.left - gap - width
		: box.left + (box.width - width) / 2;
	const y = isBeside
		? box.top + (box.height - height) / 2
		: side === "bottom"
			? box.bottom + gap
			: box.top - gap - height;

	const within = (value: number, limit: number) =>
		Math.max(gap, Math.min(value, limit - gap));
	tip.dataset.side = side;
	tip.style.left = `${within(x, innerWidth - width)}px`;
	tip.style.top = `${within(y, innerHeight - height)}px`;
}

function show() {
	const text = target?.isConnected ? textOf(target) : "";
	if (!target || !text) return;
	tip.textContent = text;
	// Opening it again puts it above a menu that opened in the meantime.
	if (tip.matches(":popover-open")) tip.hidePopover();
	tip.showPopover();
	place(target);
}

function hide() {
	clearTimeout(timer);
	if (!tip.matches(":popover-open")) return;
	tip.hidePopover();
	hiddenAt = performance.now();
}

function leave() {
	hide();
	target = undefined;
	labels.disconnect();
}

// A button can change its label, such as "Copy code" to "Copied".
const labels = new MutationObserver(show);

function enter(element: HTMLElement, delay: number) {
	if (element === target) return;
	leave();
	target = element;
	labels.observe(element, { attributeFilter: ["aria-label"] });
	timer = setTimeout(show, delay);
}

const find = (event: Event) =>
	(event.target as Element).closest?.<HTMLElement>("[data-tip]");

addEventListener("pointerover", (event) => {
	if (event.pointerType !== "mouse") return;
	const element = find(event);
	if (!element) leave();
	// Moving from one tooltip to the next needs no second wait.
	else enter(element, performance.now() - hiddenAt < 300 ? 0 : 350);
});
document.documentElement.addEventListener("pointerleave", leave);

addEventListener("focusin", (event) => {
	const element = find(event);
	if (element?.matches(":focus-visible")) enter(element, 0);
});
addEventListener("focusout", (event) => {
	if (find(event) === target) leave();
});

addEventListener("pointerdown", hide);
addEventListener(
	"scroll",
	() => {
		// The keyboard can scroll the page to the element that it moves to.
		if (target?.matches(":focus-visible")) place(target);
		else hide();
	},
	{ capture: true, passive: true },
);
addEventListener("keydown", (event) => {
	if (event.key === "Escape") hide();
});
