import {
	Blocks,
	BookOpen,
	CodeXml,
	File,
	Folder,
	House,
	Layers,
	LayoutTemplate,
	List,
	Package,
	Palette,
	PenLine,
	Play,
	Rocket,
	Search,
	Server,
	Settings,
	SquareTerminal,
} from "@lucide/astro";
import type { IconName } from "../../lib/types.ts";
import GitHub from "../components/GitHub.astro";

const icons: Record<IconName, typeof File> = {
	book: BookOpen,
	code: CodeXml,
	components: Blocks,
	file: File,
	folder: Folder,
	github: GitHub as typeof File,
	home: House,
	layers: Layers,
	layout: LayoutTemplate,
	list: List,
	package: Package,
	palette: Palette,
	pen: PenLine,
	play: Play,
	rocket: Rocket,
	search: Search,
	server: Server,
	settings: Settings,
	terminal: SquareTerminal,
};

export function getIcon(name: string) {
	const icon = icons[name as IconName];
	if (!icon) {
		throw new Error(
			`Unknown icon "${name}". Use one of: ${Object.keys(icons).join(", ")}.`,
		);
	}
	return icon;
}
