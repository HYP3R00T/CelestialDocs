/** Starts each arrival (see "rise" in global.css) the first time it is on screen. */
export function watchArrivals() {
	const observer = new IntersectionObserver(
		(entries) => {
			for (const { isIntersecting, target } of entries) {
				if (!isIntersecting) continue;
				target.classList.add("is-visible");
				target.dispatchEvent(new Event("arrive"));
				observer.unobserve(target);
			}
		},
		{ rootMargin: "0px 0px -10% 0px" },
	);
	const arrivals = ".rise, .print, .draw, .reveal:not([data-manual])";
	for (const element of document.querySelectorAll(arrivals)) {
		observer.observe(element);
	}
}

export const prefersStillness = () =>
	matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Slides the ".slider" in `list` behind `item`, or hides it. */
export function slideTo(list: HTMLElement, item?: HTMLElement | null) {
	if (!item) {
		list.style.setProperty("--slider-shown", "0");
		return;
	}
	const start = list.getBoundingClientRect().left + list.clientLeft;
	const { left, width } = item.getBoundingClientRect();
	list.style.setProperty("--slider-x", `${left - start}px`);
	list.style.setProperty("--slider-width", `${width}px`);
	list.style.setProperty("--slider-shown", "1");
}
