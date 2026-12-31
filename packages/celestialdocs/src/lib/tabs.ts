export interface TabInfo {
	label: string;
	icon?: string;
	/** The id of the tab. That of its panel ends with "-panel". */
	id: string;
}

/** What a link in a panel or a button would be, so that the Tab key gets there. */
const focusable = /<(?:a|button|input|select|textarea|summary|iframe)\b/;

const decode = (text: string) =>
	text
		.replace(/&#34;|&quot;/g, '"')
		.replace(/&lt;/g, "<")
		.replace(/&#38;|&amp;/g, "&");

/**
 * Finds the tabs between the tags of `Tabs`, and turns each one into a panel. A
 * group inside a tab is complete by then, so only the tabs of this group are left.
 */
export function readTabs(html: string, id: string) {
	const tabs: TabInfo[] = [];
	const opening = /<div data-tab="([^"]*)"(?: data-icon="([^"]*)")?>/g;
	const places = [...html.matchAll(opening)].map(({ index }) => index);
	const panels = html.replace(opening, (_, label: string, icon?: string) => {
		const index = tabs.length;
		const tab = { label: decode(label), icon, id: `${id}-${index + 1}` };
		tabs.push(tab);
		const content = html.slice(places[index], places[index + 1]);
		// The browser can still find the text of the other panels, and opens them.
		return `<div role="tabpanel" id="${tab.id}-panel" aria-labelledby="${tab.id}"${focusable.test(content) ? "" : ' tabindex="0"'}${index > 0 ? ' hidden="until-found"' : ""}>`;
	});
	return { tabs, panels };
}
