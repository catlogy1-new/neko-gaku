import React from 'react';

// NEXUS_PORTFOLIO_PARAGRAPHS_EDITOR_20261203
// A custom UI for the existing string[] field. No content schema changes.
export default function PortfolioParagraphsField(props: any) {
  const value = props.input.value;
  const paragraphs: string[] = Array.isArray(value) ? value.map(v => String(v ?? '')) : [];
  const textareas = React.useRef<(HTMLTextAreaElement | null)[]>([]);
  const [error, setError] = React.useState('');

  const change = (index: number, nextValue: string) => {
    const next = paragraphs.slice();
    next[index] = nextValue;
    props.input.onChange(next);
    setError('');
  };

  const format = (index: number, kind: 'normal' | 'h2' | 'h3' | 'h4' | 'bold') => {
    const area = textareas.current[index];
    if (!area) return;
    const source = paragraphs[index] ?? '';
    const start = area.selectionStart;
    const end = area.selectionEnd;
    let result = source;
    let nextStart = start;
    let nextEnd = end;

    if (kind === 'bold') {
      const selected = source.slice(start, end);
      const replacement = `**${selected}**`;
      result = source.slice(0, start) + replacement + source.slice(end);
      nextStart = start + 2;
      nextEnd = end + 2;
    } else {
      const lineStart = source.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const lineEndAt = source.indexOf('\n', start);
      const lineEnd = lineEndAt === -1 ? source.length : lineEndAt;
      const oldLine = source.slice(lineStart, lineEnd);
      const withoutHeading = oldLine.replace(/^#{2,4}[ \t]+/, '');
      const prefix = kind === 'normal' ? '' : `${'#'.repeat(Number(kind[1]))} `;
      const nextLine = prefix + withoutHeading;
      result = source.slice(0, lineStart) + nextLine + source.slice(lineEnd);
      const shift = nextLine.length - oldLine.length;
      nextStart = Math.max(lineStart, start + shift);
      nextEnd = Math.max(nextStart, end + shift);
    }

    change(index, result);
    requestAnimationFrame(() => {
      const updated = textareas.current[index];
      if (!updated) return;
      updated.focus();
      updated.setSelectionRange(nextStart, nextEnd);
    });
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= paragraphs.length) return;
    const next = paragraphs.slice();
    [next[index], next[target]] = [next[target], next[index]];
    props.input.onChange(next);
  };

  if (value != null && !Array.isArray(value)) {
    return <p role="alert">Paragraphs の値が配列ではありません。変更せず終了してください。</p>;
  }

  return (
    <section className="nexus-portfolio-paragraph-editor" style={{ width: '100%', maxWidth: '100%' }}>
      <div style={{ fontWeight: 600, marginBottom: '9px' }}>Paragraphs</div>
      {paragraphs.map((paragraph, index) => (
        <div key={index} style={{ marginBottom: '16px', border: '1px solid #d2d2d8', borderRadius: '7px', padding: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '9px' }}>
            {([
              ['normal', '通常'], ['h2', '見出し・大'],
              ['h3', '見出し・中'], ['h4', '見出し・小'], ['bold', 'B 太字'],
            ] as const).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => format(index, kind)}
                style={{ padding: '7px 9px', border: '1px solid #aaa', borderRadius: '5px', background: kind === 'bold' ? '#303430' : '#202420', color: kind === 'bold' ? '#fff' : '#c7ef55', fontSize: '12px', cursor: 'pointer' }}
              >{label}</button>
            ))}
          </div>
          <textarea
            ref={(node) => { textareas.current[index] = node; }}
            value={paragraph}
            onChange={event => change(index, event.target.value)}
            rows={12}
            aria-label={`Paragraph ${index + 1}`}
            style={{ display: 'block', width: '100%', minHeight: '220px', boxSizing: 'border-box', borderRadius: '5px', border: '1px solid #aaa', padding: '12px', lineHeight: 1.7, fontSize: '15px', resize: 'vertical' }}
          />
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px' }}>段落 {index + 1}</span>
            <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>↑ 上へ</button>
            <button type="button" disabled={index >= paragraphs.length - 1} onClick={() => move(index, 1)}>↓ 下へ</button>
            <button type="button" onClick={() => {
              if (!window.confirm(`段落 ${index + 1} を削除しますか？`)) return;
              props.input.onChange(paragraphs.filter((_, i) => i !== index));
            }}>段落を削除</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => props.input.onChange([...paragraphs, ''])} style={{ padding: '10px 14px', border: '1px solid #888', borderRadius: '5px', background: '#202420', color: '#fff' }}>
        + 段落を追加
      </button>
      <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>見出しは該当行にカーソルを置いて選択。太字は文字を範囲選択してBを押してください。最後に記事全体をSaveします。</p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
