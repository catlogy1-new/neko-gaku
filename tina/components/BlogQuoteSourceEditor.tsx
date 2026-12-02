import React from 'react';
import { quoteItems, updateQuoteSource } from './blogQuoteSourceUtils';

// NEXUS_LIVE_QUOTE_SOURCE_EDITOR_20261202
export default function BlogQuoteSourceEditor(props: any) {
  const [selection, setSelection] = React.useState<{
    index: number;
    signature: string;
  } | null>(null);
  const [draft, setDraft] = React.useState('');
  const [error, setError] = React.useState('');

  const children = Array.isArray(props.input.value?.children)
    ? props.input.value.children : [];
  const quotes = quoteItems(children);
  const selected = quotes.find(
    item => selection?.index === item.index &&
      selection?.signature === item.signature
  );

  if (quotes.length === 0) return null;

  const select = (indexString: string) => {
    const item = quotes.find(q => String(q.index) === indexString);
    setSelection(item ? { index: item.index, signature: item.signature } : null);
    setDraft(item?.source ?? '');
    setError('');
  };

  const changeSource = (value: string) => {
    setDraft(value);
    try {
      if (!selected) throw new Error('引用を選択し直してください');
      const current = props.input.value;
      if (!Array.isArray(current?.children)) {
        throw new Error('本文を読み込めません');
      }
      props.input.onChange({
        ...current,
        children: updateQuoteSource(
          current.children, selected.index, selected.signature, value
        ),
      });
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <section
      className="nexus-quote-source-editor"
      style={{
        padding: '16px', marginBottom: '16px',
        border: '1px solid #aaa', borderRadius: '8px',
      }}
    >
      <label htmlFor="nexus-quote-picker" style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>
        引用の出典
      </label>
      <select
        id="nexus-quote-picker"
        value={selected ? String(selected.index) : ''}
        onChange={e => select(e.target.value)}
        style={{
          boxSizing: 'border-box', width: '100%', maxWidth: '100%',
          padding: '9px', marginBottom: '12px',
        }}
      >
        <option value="">引用文を選択してください</option>
        {quotes.map((quote, i) => (
          <option key={quote.index} value={quote.index}>
            {`引用 ${i + 1}: ${quote.quote.replace(/\s+/g, ' ').slice(0, 75)}`}
          </option>
        ))}
      </select>

      {selected && (
        <>
          <label htmlFor="nexus-quote-source-input" style={{ display: 'block', marginBottom: '6px' }}>
            出典・著者名
          </label>
          <input
            id="nexus-quote-source-input"
            type="text"
            value={draft}
            onChange={e => changeSource(e.target.value)}
            onBlur={() => props.onCommit?.()}
            placeholder="例：猫学"
            style={{
              boxSizing: 'border-box', width: '100%', padding: '10px',
              border: '1px solid #aaa', borderRadius: '5px',
            }}
          />
          <div style={{ marginTop: '14px' }} aria-label="引用と出典のプレビュー">
            <blockquote style={{
              margin: 0, padding: '20px 22px', background: '#171918',
              border: '1px solid #343936', borderRadius: '4px',
              color: '#eee', whiteSpace: 'pre-wrap', lineHeight: 1.8,
            }}>
              {selected.quote}
            </blockquote>
            {draft.trim() && (
              <div style={{
                marginTop: '7px', color: '#777', fontSize: '13px',
                textAlign: 'right', overflowWrap: 'anywhere',
              }}>
                {draft}
              </div>
            )}
          </div>
          <p style={{ fontSize: '12px', margin: '10px 0 0' }}>
            出典は入力中に本文へ反映されます。個別の保存は不要です。
            最後に記事全体をSaveしてください。
          </p>
        </>
      )}
      {error && <p role="alert" style={{ color: '#c62828' }}>{error}</p>}
    </section>
  );
}
