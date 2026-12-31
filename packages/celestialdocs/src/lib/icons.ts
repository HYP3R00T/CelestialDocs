import type { SvgComponent } from "astro/types";
import type { IconName } from "../../lib/types.ts";

/** Icons that our own components use, besides the ones people can choose. */
const internal = [
	"check",
	"copy",
	"fullscreen",
	"info",
	"moon",
	"pause",
	"screen",
	"shield",
	"sun",
	"tag",
	"tip",
	"warning",
	"wrap",
] as const;

/** Every icon there is. */
export type AnyIcon = IconName | (typeof internal)[number];

/**
 * Filled icons, one file each. Thin symbols such as arrows and chevrons would
 * be hard to read filled, so those come from Lucide.
 */
const files = import.meta.glob<SvgComponent>("../assets/icons/*.svg", {
	eager: true,
	import: "default",
});

const icons = new Map(
	Object.entries(files).map(([path, icon]) => [
		path.replace(/^.*\/|\.svg$/g, ""),
		icon,
	]),
);

export function getIcon(name: string) {
	const icon = icons.get(name);
	if (!icon) {
		const names = [...icons.keys()].filter(
			(key) => !internal.some((name) => name === key),
		);
		throw new Error(`Unknown icon "${name}". Use one of: ${names.join(", ")}.`);
	}
	return icon;
}
