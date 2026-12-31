import Callout from "../components/mdx/Callout.astro";
import Card from "../components/mdx/Card.astro";
import CardGrid from "../components/mdx/CardGrid.astro";
import CodePreview from "../components/mdx/CodePreview.astro";
import DocHeading2 from "../components/mdx/Heading2.astro";
import DocHeading3 from "../components/mdx/Heading3.astro";
import Steps from "../components/mdx/Steps.astro";
import Table from "../components/mdx/Table.astro";

/** What Markdown pages can use without an import. */
export const components = {
	h2: DocHeading2,
	h3: DocHeading3,
	table: Table,
	Callout,
	CodePreview,
	Card,
	CardGrid,
	Steps,
};
