import config from "virtual:celestialdocs/config";

export type Version = (typeof config.versions)[number];

/** Empty when a dev server that started before versions existed is still running. */
export const versions: Version[] = config.versions ?? [];

/** Whether search engines should leave out a version. */
export const isHidden = (version: Version | undefined) =>
	version?.hidden ?? ["upcoming", "archived"].includes(version?.status ?? "");
