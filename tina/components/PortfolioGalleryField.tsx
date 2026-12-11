import React from 'react';
import { ImageField } from 'tinacms';

type GalleryImage = { src?: string; title?: string; alt?: string; [key: string]: any };
const PAGE_SIZE = 12;
const b = {
  padding: '7px 11px',
  border: '1px solid #888',
  background: '#202420',
  color: '#fff',
  borderRadius: 5,
  cursor: 'pointer',
} as const;

// NEXUS_PORTFOLIO_GALLERY_PAGED_EDITOR_20261207
// Changes the editing UI, not the schema, stored images, or published gallery.
export default function PortfolioGalleryField(props: any) {
  const raw = props.input.value;
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(0);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [moveNotice, setMoveNotice] = React.useState('');

  // An optional gallery may arrive as an empty string or empty object.
  // Treat only empty values as unset; preserve warnings for nonempty invalid data.
  const unset =
    raw == null ||
    raw === '' ||
    (typeof raw === 'object' &&
      !Array.isArray(raw) &&
      Object.keys(raw).length === 0);
  const valid = unset || Array.isArray(raw);
  const images: GalleryImage[] = Array.isArray(raw) ? raw : [];
  if (!valid)
    return <p role="alert">Gallery Images が配列ではありません。保存せず確認してください。</p>;

  const update = (next: GalleryImage[]) => props.input.onChange(next);
  const patch = (index: number, part: Partial<GalleryImage>) =>
    update(images.map((img, i) => (i === index ? { ...img, ...part } : img)));

  const term = search.trim().toLocaleLowerCase();
  const matches = images
    .map((img, index) => ({ img, index }))
    .filter(
      ({ img, index }) =>
        !term ||
        [img.title, img.alt, img.src, String(index + 1)].some((value) =>
          String(value ?? '')
            .toLocaleLowerCase()
            .includes(term),
        ),
    );
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const shown = matches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const active = selected != null ? images[selected] : undefined;

  const add = () => {
    const nextIndex = images.length;
    update([...images, { src: '', title: '', alt: '' }]);
    setSearch('');
    setPage(Math.floor(nextIndex / PAGE_SIZE));
    setSelected(nextIndex);
  };
  // NEXUS_GALLERY_PREVIEW_SCROLL_20261207
  // Restore iframe scroll after Tina replaces the gallery island HTML.
  const preservePreviewScroll = (): boolean => {
    for (const frame of document.querySelectorAll('iframe')) {
      try {
        const view = frame.contentWindow;
        const island = frame.contentDocument?.querySelector(
          '[data-tina-island*="portfolio-gallery"]',
        );
        if (!view || !island) continue;

        const x = view.scrollX;
        const y = view.scrollY;
        const restore = () => {
          try {
            view.scrollTo({ left: x, top: y, behavior: 'instant' });
          } catch {
            // The preview iframe may have navigated.
          }
        };

        const observer = new MutationObserver(() => {
          observer.disconnect();
          restore();
          view.requestAnimationFrame(restore);
        });
        observer.observe(island, { childList: true });
        window.setTimeout(() => observer.disconnect(), 6000);
        return true;
      } catch {
        // Ignore unrelated cross-origin iframes.
      }
    }
    return false;
  };

  // NEXUS_GALLERY_MOVE_FEEDBACK_20261207
  const move = (index: number, offset: number) => {
    const live = props.form?.getFieldState?.(props.input.name)?.value;
    const current: GalleryImage[] = Array.isArray(live) ? live : images;
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= current.length) return;

    const previewTracked = preservePreviewScroll();
    const next = current.slice();
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];

    if (typeof props.form?.change === 'function') {
      props.form.change(props.input.name, next);
    } else {
      update(next);
    }

    setSearch('');
    setPage(Math.floor(nextIndex / PAGE_SIZE));
    setSelected(nextIndex);
    setMoveNotice(
      `移動操作：${index + 1}番 → ${nextIndex + 1}番（未保存）` +
        (previewTracked ? ' / プレビュー位置を追跡中' : ' / プレビュー未検出'),
    );
  };

  const remove = (index: number) => {
    if (
      !window.confirm(`写真 ${index + 1} を一覧から削除しますか？（画像ファイル自体は消しません）`)
    )
      return;
    update(images.filter((_, i) => i !== index));
    setSelected(null);
  };
  const label: React.CSSProperties = { display: 'block', marginBottom: 4, fontWeight: 600 };
  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: 9,
    border: '1px solid #aaa',
    borderRadius: 5,
  };

  return (
    <section style={{ width: '100%', minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 9,
          marginBottom: 12,
        }}
      >
        <strong>Gallery Images（{images.length}枚）</strong>
        <button type="button" style={b} onClick={add}>
          ＋ 写真を追加
        </button>
      </div>
      <input
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }}
        placeholder="タイトル・画像名・番号で検索"
        aria-label="写真を検索"
        style={{ ...inputStyle, marginBottom: 12 }}
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))',
          gap: 10,
        }}
      >
        {shown.map(({ img, index }) => (
          <button
            type="button"
            key={index}
            onClick={() => setSelected(index)}
            aria-pressed={selected === index}
            style={{
              textAlign: 'left',
              padding: 5,
              minWidth: 0,
              borderRadius: 6,
              border: selected === index ? '3px solid #82ae13' : '1px solid #aaa',
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                height: 108,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#222',
                overflow: 'hidden',
              }}
            >
              {img.src ? (
                <img
                  src={img.src}
                  alt={img.title || `写真 ${index + 1}`}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ color: '#ddd', fontSize: 12 }}>画像未設定</span>
              )}
            </div>
            <div style={{ fontSize: 12, padding: '6px 2px', overflowWrap: 'anywhere' }}>
              {index + 1}. {img.title || 'Untitled'}
            </div>
          </button>
        ))}
      </div>
      {!shown.length && <p>該当する写真はありません。</p>}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          margin: '14px 0',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          style={b}
          disabled={currentPage === 0}
          onClick={() => {
            setPage(currentPage - 1);
            setSelected(null);
          }}
        >
          ← 前へ
        </button>
        <span>
          {currentPage + 1} / {pages} ページ（検索結果 {matches.length}枚）
        </span>
        <button
          type="button"
          style={b}
          disabled={currentPage + 1 >= pages}
          onClick={() => {
            setPage(currentPage + 1);
            setSelected(null);
          }}
        >
          次へ →
        </button>
      </div>
      {active && selected !== null && (
        <div style={{ border: '1px solid #aaa', borderRadius: 8, padding: 14, marginTop: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>
            写真 {selected + 1} / {images.length} を編集
          </h3>
          <ImageField
            {...({
              ...props,
              field: {
                type: 'image',
                name: 'src',
                label: 'Image',
                required: true,
                namespace: [...(props.field.namespace ?? []), String(selected), 'src'],
              },
              input: {
                ...props.input,
                name: `${props.input.name}.${selected}.src`,
                value: active.src ?? '',
                onChange: (value: string) => patch(selected, { src: value }),
              },
            } as any)}
          />
          {!active.src && (
            <p style={{ color: '#b24b38', fontSize: 12 }}>画像を指定してから保存してください。</p>
          )}
          <label style={{ display: 'block', marginTop: 12 }}>
            <span style={label}>Title</span>
            <input
              style={inputStyle}
              value={active.title ?? ''}
              onChange={(e) => patch(selected, { title: e.target.value })}
            />
          </label>
          <label style={{ display: 'block', marginTop: 12 }}>
            <span style={label}>Alt Text</span>
            <input
              style={inputStyle}
              value={active.alt ?? ''}
              onChange={(e) => patch(selected, { alt: e.target.value })}
            />
          </label>
          <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginTop: 14 }}>
            <button
              type="button"
              style={b}
              disabled={selected === 0}
              onClick={() => move(selected, -1)}
            >
              ↑ 1つ上に移動
            </button>
            <button
              type="button"
              style={b}
              disabled={selected === images.length - 1}
              onClick={() => move(selected, 1)}
            >
              ↓ 1つ下に移動
            </button>
            <button
              type="button"
              style={{ ...b, background: '#713b3b' }}
              onClick={() => remove(selected)}
            >
              写真を一覧から削除
            </button>
            <button type="button" style={b} onClick={() => setSelected(null)}>
              編集を閉じる
            </button>
          </div>
          <p
            role="status"
            aria-live="polite"
            style={{ marginTop: 12, fontWeight: 700, lineHeight: 1.5 }}
          >
            {moveNotice || '↑↓ は写真の表示順を変更します。'}
          </p>
        </div>
      )}
      <p style={{ fontSize: 12, opacity: 0.7, marginTop: 12 }}>
        変更後はTinaCMSの「Save」で保存してください。画像ファイル・他のコンテンツは変更しません。
      </p>
    </section>
  );
}
