// NEXUS_LIVE_QUOTE_SOURCE_UTILS_20261202
export const sourcePrefix = '出典：';

export function textOf(node: any): string {
  if (typeof node?.text === 'string') return node.text;
  if (!Array.isArray(node?.children)) return '';
  return node.children.map(textOf).join('');
}

export function isQuote(node: any): boolean {
  return node?.type === 'blockquote' || node?.type === 'quote';
}

export function isSourceParagraph(node: any): boolean {
  return node?.type === 'p' &&
    Array.isArray(node.children) &&
    textOf(node).trimStart().startsWith(sourcePrefix);
}

export function quoteItems(children: any[]) {
  return children.flatMap((node: any, index: number) => {
    if (!isQuote(node)) return [];
    const next = children[index + 1];
    return [{
      index,
      signature: JSON.stringify(node),
      quote: textOf(node),
      source: isSourceParagraph(next)
        ? textOf(next).trimStart().slice(sourcePrefix.length).trim()
        : '',
    }];
  });
}

export function updateQuoteSource(
  children: any[],
  quoteIndex: number,
  expectedSignature: string,
  draft: string,
) {
  const quote = children[quoteIndex];
  if (!isQuote(quote) || JSON.stringify(quote) !== expectedSignature) {
    throw new Error('引用文が変更されています。引用を選択し直してください');
  }
  const next = children.slice();
  const sourceIndex = quoteIndex + 1;
  const hasSource = isSourceParagraph(next[sourceIndex]);
  const value = draft.replace(/\r?\n/g, ' ').trim();

  if (!value) {
    if (hasSource) next.splice(sourceIndex, 1);
    return next;
  }

  const sourceNode = {
    type: 'p',
    children: [{ type: 'text', text: sourcePrefix + value }],
  };
  if (hasSource) next[sourceIndex] = sourceNode;
  else next.splice(sourceIndex, 0, sourceNode);
  return next;
}
