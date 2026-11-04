import styles from "@/app/page.module.css";

export function MessageText({ content }: { content: string }) {
	function renderInlineCode(text: string) {
		return text.split(/(`[^`\n]+`)/g).map((part, partIndex) => {
			if (part.startsWith("`") && part.endsWith("`")) {
				return (
					<code className={styles.inlineCode} key={`${partIndex}-${part}`}>
						{part.slice(1, -1)}
					</code>
				);
			}

			return part;
		});
	}

	return content.split(/\n{2,}/).map((block, index) => {
		const heading = block.match(/^#{1,3}\s+(.+?)(?:\n|$)/);

		if (heading) {
			const body = block.slice(heading[0].length).trim();
			return (
				<div className={styles.textBlock} key={`${index}-${heading[1]}`}>
					<h3>{renderInlineCode(heading[1])}</h3>
					{body && <p>{renderInlineCode(body)}</p>}
				</div>
			);
		}

		return (
			<p className={styles.textBlock} key={`${index}-${block.slice(0, 20)}`}>
				{renderInlineCode(block)}
			</p>
		);
	});
}
