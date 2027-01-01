import files from "virtual:celestialdocs/icons";
import { findIcon, loadIcons, unknownIcon } from "../integration/icons.js";
import type { IconName } from "../integration/types.ts";

/** Every icon there is. "screen" is a drawing that only our own components use. */
export type AnyIcon = IconName | "screen";

/** The drawing of an icon for a size in pixels. This only runs during the build. */
export const getIcon = (name: AnyIcon, size: number) =>
	findIcon(loadIcons(files.fluent, files.own), name, size);

/** What is wrong with the name of an icon, or nothing. */
export function iconProblem(name: string) {
	const icons = loadIcons(files.fluent, files.own);
	return icons.has(name) ? undefined : unknownIcon(icons, name);
}
