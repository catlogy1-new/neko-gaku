// NEXUS_BLOG_QUOTE_SOURCE_RENDERER_20261202
// Pairs a Markdown blockquote with an immediately following "出典：" paragraph.
export function rehypeBlogQuoteSources() {
  return (tree, file) => {
    const path = String(file?.path || file?.history?.[0] || '').replace(/\\/g, '/');
    if (!path.includes('/src/content/blog/') || !/\.mdx?$/.test(path)) return;

    const plainText = node => {
      if (node?.type === 'text') return String(node.value || '');
      return Array.isArray(node?.children)
        ? node.children.map(plainText).join('') : '';
    };

    function visit(parent) {
      if (!Array.isArray(parent?.children)) return;
      const result = [];
      const nodes = parent.children;
      for (let i = 0; i < nodes.length; i++) {
        const quote = nodes[i];
        // remark-rehype inserts blank text nodes between block elements.
        // Ignore them only when looking for an attribution paragraph.
        let sourceIndex = i + 1;
        while (sourceIndex < nodes.length &&
          nodes[sourceIndex]?.type === 'text' &&
          !String(nodes[sourceIndex]?.value || '').trim()) {
          sourceIndex++;
        }
        const possibleSource = nodes[sourceIndex];
        if (quote?.type === 'element' && quote.tagName === 'blockquote' &&
            possibleSource?.type === 'element' && possibleSource.tagName === 'p') {
          const match = /^\s*出典：\s*(\S[\s\S]*)$/.exec(plainText(possibleSource));
          if (match) {
            const classNames = Array.isArray(quote.properties?.className)
              ? quote.properties.className : [];
            result.push({
              type: 'element', tagName: 'figure',
              properties: { className: ['nexus-quote-enhanced'] },
              children: [
                { ...quote, properties: {
                  ...quote.properties,
                  className: [...classNames, 'nexus-quote__body'],
                } },
                { type: 'element', tagName: 'figcaption',
                  properties: { className: ['nexus-quote__source'] },
                  children: [{ type: 'text', value: match[1].trim() }],
                },
              ],
            });
            i = sourceIndex;
            continue;
          }
        }
        visit(quote);
        result.push(quote);
      }
      parent.children = result;
    }
    visit(tree);
  };
}
