/**
 * Turns the questions of an FAQ from parts that open into plain headings with
 * their answers. An answer can have parts that open of its own, which stay.
 */
export function showAnswers(html: string) {
	const open: boolean[] = [];
	return html
		.replace(/<details\b[^>]*>|<\/details>/g, (tag) => {
			if (tag.startsWith("</")) return open.pop() ? "</div>" : tag;
			const isQuestion = /class="faq[ "]/.test(tag);
			open.push(isQuestion);
			return isQuestion ? tag.replace("<details", "<div") : tag;
		})
		.replace(
			/(<div\b[^>]*class="faq[ "][^>]*>\s*)<summary\b[^>]*>([\s\S]*?)<\/summary>/g,
			"$1<h3>$2</h3>",
		);
}
