// NEXUS_PORTFOLIO_TEXT_MARKDOWN_MINI_20261203
// Preserve the existing array-of-strings frontmatter. Format only explicit
// ## / ### / #### headings and **bold** spans; never interpret arbitrary HTML.
export type PortfolioNoteBlock = {
  kind: 'paragraph' | 'h2' | 'h3' | 'h4';
  text: string;
};

export function portfolioNoteBlocks(source: string): PortfolioNoteBlock[] {
  const normalized = String(source ?? '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];
  const result: PortfolioNoteBlock[] = [];
  for (const section of normalized.split(/\n(?:[ \t]*\n)+/)) {
    let lines: string[] = [];
    const flush = () => {
      if (lines.length) {
        result.push({ kind: 'paragraph', text: lines.join('\n') });
        lines = [];
      }
    };
    for (const line of section.split('\n')) {
      const heading = /^(#{2,4})[ \t]+(.+)$/.exec(line);
      if (heading) {
        flush();
        result.push({
          kind: (`h${heading[1].length}` as 'h2' | 'h3' | 'h4'),
          text: heading[2],
        });
      } else {
        lines.push(line);
      }
    }
    flush();
  }
  return result;
}

export function portfolioNoteInline(source: string): Array<{ text: string; bold: boolean }> {
  const result: Array<{ text: string; bold: boolean }> = [];
  const regex = /\*\*([^*\n]+)\*\*/g;
  let cursor = 0;
  for (const match of source.matchAll(regex)) {
    const index = match.index ?? 0;
    if (index > cursor) result.push({ text: source.slice(cursor, index), bold: false });
    result.push({ text: match[1], bold: true });
    cursor = index + match[0].length;
  }
  if (cursor < source.length) result.push({ text: source.slice(cursor), bold: false });
  return result;
}
