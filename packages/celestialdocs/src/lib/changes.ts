import config from "virtual:celestialdocs/config";
import { lastChanges } from "../integration/changes.js";

let changes: Map<string, string> | undefined;

/** When a file of the project last changed. Only a build looks, because it takes a moment. */
export function changedAt(file: string) {
	if (import.meta.env.DEV) return;
	changes ??= lastChanges(config.root);
	return changes.get(file.replaceAll("\\", "/"));
}
