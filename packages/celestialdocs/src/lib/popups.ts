/** Closes a <details data-popup> on a click elsewhere or with the Escape key. */
const openPopups = () =>
	document.querySelectorAll<HTMLDetailsElement>("[data-popup][open]");

addEventListener("click", (event) => {
	for (const popup of openPopups()) {
		if (!popup.contains(event.target as Node)) popup.open = false;
	}
});

addEventListener("keydown", (event) => {
	if (event.key !== "Escape") return;
	for (const popup of openPopups()) {
		// Without this, Escape would also close the menu around it.
		event.preventDefault();
		popup.open = false;
		popup.querySelector("summary")?.focus();
	}
});

export {};
