import React from "react";
import { MdxFieldPlugin } from "tinacms";
import { parseMDX } from "@tinacms/mdx";
import BlogQuoteSourceEditor from "./BlogQuoteSourceEditor";
import { normalizeBlogHashtags } from "./blogHashtagPlain";

export function normalizeProse(raw: string): string {
  const hardBreak = String.fromCharCode(92) + "\n";

  return raw
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n[ \t]*\n+/)
    .filter(Boolean)
    .map((paragraph) =>
      paragraph.split("\n").map((line) => line.trimEnd()).join(hardBreak)
    )
    .join("\n\n");
}


// NEXUS_BLOG_ALIGNMENT_20261202
const alignmentMarker = /^<div class="nexus-text-align-marker" data-align="(?:center|right)" aria-hidden="true"><\/div>$/;

function paragraphText(node: any): string {
  if (!node || typeof node !== "object") return "";
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(paragraphText).join("");
}


// NEXUS_LIVE_IMAGE_CAPTION_20261202
function collectBlogImages(
  nodes: any[],
  prefix: number[] = []
): { path: string; node: any }[] {
  const result: { path: string; node: any }[] = [];

  nodes.forEach((node, index) => {
    const path = [...prefix, index];

    if (node?.type === "img" && typeof node.url === "string") {
      result.push({ path: path.join("."), node });
    }

    if (Array.isArray(node?.children)) {
      result.push(...collectBlogImages(node.children, path));
    }
  });

  return result;
}

function updateBlogImage(
  nodes: any[],
  path: number[],
  originalUrl: string,
  field: "alt" | "caption",
  value: string
): any[] {
  const index = path[0];

  if (!Number.isInteger(index) || !nodes[index]) {
    throw new Error("画像の位置が変更されました");
  }

  const next = nodes.slice();
  const node = next[index];

  if (path.length === 1) {
    if (node.type !== "img" || node.url !== originalUrl) {
      throw new Error("対象の画像が変更されました");
    }

    next[index] = { ...node, [field]: value };
  } else {
    if (!Array.isArray(node.children)) {
      throw new Error("画像を特定できません");
    }

    next[index] = {
      ...node,
      children: updateBlogImage(
        node.children,
        path.slice(1),
        originalUrl,
        field,
        value
      ),
    };
  }

  return next;
}

export default function BlogBodyPasteField(props: any) {
  const safeInput = {
    ...props.input,
    onChange: (value: any) =>
      props.input.onChange(normalizeBlogHashtags(value)),
  };

  const [draft, setDraft] = React.useState("");
  const [revision, setRevision] = React.useState(0);
  const [error, setError] = React.useState("");

  const [alignmentTarget, setAlignmentTarget] = React.useState<{
    index: number;
    signature: string;
  } | null>(null);
  const [alignmentError, setAlignmentError] = React.useState("");

  const bodyChildren = Array.isArray(props.input.value?.children)
    ? props.input.value.children
    : [];


  const [imagePath, setImagePath] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [altDraft, setAltDraft] = React.useState("");
  const [captionDraft, setCaptionDraft] = React.useState("");
  const [imageError, setImageError] = React.useState("");

  const images = collectBlogImages(bodyChildren);

  const selectedImage = images.find(
    (item) =>
      item.path === imagePath &&
      item.node.url === imageUrl
  );

  const selectImage = (item: {
    path: string;
    node: any;
  }) => {
    setImagePath(item.path);
    setImageUrl(item.node.url);
    setAltDraft(item.node.alt ?? "");
    setCaptionDraft(item.node.caption ?? "");
    setImageError("");
  };

  const editImage = (
    field: "alt" | "caption",
    value: string
  ) => {
    try {
      if (!selectedImage) {
        throw new Error("画像を選択してください");
      }

      const current = props.input.value;

      if (!Array.isArray(current?.children)) {
        throw new Error("本文を読み込めません");
      }

      const path = imagePath.split(".").map(Number);

      safeInput.onChange({
        ...current,
        children: updateBlogImage(
          current.children,
          path,
          imageUrl,
          field,
          value
        ),
      });

      setImageError("");
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : String(err)
      );
    }
  };

  const paragraphs = bodyChildren
    .map((node: any, index: number) => ({
      node,
      index,
      signature: JSON.stringify(node),
      preview: paragraphText(node).replace(/\s+/g, " ").trim(),
    }))
    .filter((item: any) =>
      item.node?.type === "p" && item.preview.length > 0
    );

  const selectedParagraph = paragraphs.find(
    (item: any) =>
      alignmentTarget !== null &&
      item.index === alignmentTarget.index &&
      item.signature === alignmentTarget.signature
  );

  const setParagraphAlignment = (
    alignment: "left" | "center" | "right"
  ) => {
    try {
      if (!selectedParagraph) {
        throw new Error("先に対象の段落を選択してください");
      }

      const current = props.input.value;
      const children = current?.children;

      if (!Array.isArray(children)) {
        throw new Error("本文を読み込めません");
      }

      let index = selectedParagraph.index;
      const next = children.slice();

      if (next[index]?.type !== "p") {
        throw new Error("対象の段落が変更されました");
      }

      // Remove any previous alignment marker immediately before
      // this paragraph. Never rewrite the paragraph content itself.
      const previous = next[index - 1];

      if (
        previous?.type === "html" &&
        typeof previous.value === "string" &&
        alignmentMarker.test(previous.value.trim())
      ) {
        next.splice(index - 1, 1);
        index -= 1;
      }

      if (alignment !== "left") {
        const html =
          `<div class="nexus-text-align-marker" data-align="${alignment}" aria-hidden="true"></div>`;

        const parsed = parseMDX(
          html,
          props.field,
          (url: string) => url
        );

        if (
          parsed.children.length !== 1 ||
          parsed.children[0]?.type !== "html"
        ) {
          throw new Error("配置指定の生成に失敗しました");
        }

        next.splice(index, 0, parsed.children[0]);
        index += 1;
      }

      safeInput.onChange({
        ...current,
        children: next,
      });

      setAlignmentTarget({
        index,
        signature: selectedParagraph.signature,
      });

      setRevision((value) => value + 1);
      setAlignmentError("");
    } catch (err) {
      setAlignmentError(
        err instanceof Error ? err.message : String(err)
      );
    }
  };


  const append = () => {
    if (!draft.trim()) return;

    try {
      const markdown = normalizeProse(draft);
      const parsed = parseMDX(markdown, props.field, (url: string) => url);

      if (
        !Array.isArray(parsed.children) ||
        parsed.children.some((node: any) => node.type === "invalid_markdown")
      ) {
        throw new Error("Markdown変換に失敗しました");
      }

      const previous = props.input.value?.children;
      const existing = Array.isArray(previous) ? previous : [];

      if (existing.some((node: any) => node.type === "invalid_markdown")) {
        throw new Error("既存本文を正常に読み込めません");
      }

      const empty =
        existing.length === 1 &&
        existing[0]?.type === "p" &&
        existing[0]?.children?.length === 1 &&
        existing[0].children[0]?.text === "";

      safeInput.onChange({
        type: "root",
        children: [
          ...(empty ? [] : existing),
          ...parsed.children,
        ],
      });

      setRevision((value) => value + 1);
      setDraft("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div
      className="nexus-blog-body-editor"
      style={{
        width: "min(960px, calc(100vw - 80px))",
        maxWidth: "none",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        @media (min-width: 768px) {
          div:has(> .nexus-blog-body-editor) {
            width: min(960px, calc(100vw - 80px)) !important;
            max-width: none !important;
            min-width: 0 !important;
          }
        }

        .nexus-blog-body-editor [data-slate-editor="true"] {
          min-height: 380px !important;
          box-sizing: border-box;
        }

        .nexus-blog-body-editor textarea {
          box-sizing: border-box;
          max-width: 100%;
        }
      `}</style>
      <div style={{
        padding: "16px",
        marginBottom: "16px",
        border: "1px solid #aaa",
        borderRadius: "8px"
      }}>
        <label style={{ display: "block", marginBottom: "8px" }}>
          英文貼り付け専用欄
        </label>

        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={9}
          placeholder="メモ帳から英文を貼り付けてください"
          style={{
            width: "100%",
            padding: "10px",
            border: "1px solid #aaa",
            borderRadius: "5px"
          }}
        />

        <p style={{ fontSize: "12px", margin: "8px 0" }}>
          1回の改行＝行内改行 / 空行＝段落区切り
        </p>

        <button
          type="button"
          disabled={!draft.trim()}
          onClick={append}
          style={{
            padding: "8px 14px",
            background: "#222",
            color: "#fff",
            borderRadius: "5px",
            cursor: "pointer"
          }}
        >
          本文の末尾に追加
        </button>

        {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
      </div>


      <div
        className="nexus-blog-alignment-controls"
        style={{
          padding: "16px",
          marginBottom: "16px",
          border: "1px solid #aaa",
          borderRadius: "8px",
        }}
      >
        <label
          htmlFor="nexus-blog-alignment-target"
          style={{ display: "block", marginBottom: "8px" }}
        >
          段落の配置
        </label>

        <select
          id="nexus-blog-alignment-target"
          value={selectedParagraph ? String(selectedParagraph.index) : ""}
          onChange={(event) => {
            const item = paragraphs.find(
              (p: any) => String(p.index) === event.target.value
            );
            setAlignmentTarget(
              item
                ? { index: item.index, signature: item.signature }
                : null
            );
            setAlignmentError("");
          }}
          style={{
            display: "block",
            width: "100%",
            maxWidth: "100%",
            padding: "9px",
            marginBottom: "12px",
            boxSizing: "border-box",
          }}
        >
          <option value="">配置する段落を選択してください</option>
          {paragraphs.map((item: any, order: number) => (
            <option key={item.index} value={item.index}>
              {`段落 ${order + 1}: ${item.preview.slice(0, 90)}`}
            </option>
          ))}
        </select>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {([
            ["left", "左寄せ"],
            ["center", "中央寄せ"],
            ["right", "右寄せ"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={!selectedParagraph}
              onClick={() => setParagraphAlignment(value)}
              style={{
                padding: "9px 14px",
                borderRadius: "5px",
                border: "1px solid #888",
                background: "#222",
                color: "#fff",
                cursor: selectedParagraph ? "pointer" : "not-allowed",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <p style={{ fontSize: "12px", margin: "10px 0 0" }}>
          選択した段落の配置だけを変更します。
          段落内の文字や改行は変更しません。
        </p>

        {alignmentError && (
          <p role="alert" style={{ color: "#c62828" }}>
            {alignmentError}
          </p>
        )}
      </div>


      {images.length > 0 && (
        <section
          className="nexus-image-caption-live"
          style={{
            border: "1px solid #aaa",
            borderRadius: "8px",
            padding: "16px",
            marginBottom: "16px",
          }}
        >
          <div style={{
            fontWeight: 600,
            marginBottom: "12px",
          }}>
            画像のALT・キャプション
          </div>

          <div style={{
            display: "flex",
            gap: "10px",
            overflowX: "auto",
            paddingBottom: "10px",
          }}>
            {images.map((item, index) => {
              const active =
                selectedImage?.path === item.path;

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => selectImage(item)}
                  aria-pressed={active}
                  style={{
                    flex: "0 0 118px",
                    minWidth: "118px",
                    padding: "6px",
                    borderRadius: "6px",
                    border: active
                      ? "2px solid #88bb00"
                      : "1px solid #aaa",
                    background: active
                      ? "#eef5db"
                      : "transparent",
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={item.node.url}
                    alt=""
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "75px",
                      objectFit: "contain",
                    }}
                  />
                  <span style={{
                    display: "block",
                    marginTop: "5px",
                    fontSize: "12px",
                  }}>
                    画像 {index + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedImage && (
            <div style={{ marginTop: "14px" }}>
              <label
                htmlFor="nexus-live-image-alt"
                style={{
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                ALT（代替テキスト）
              </label>

              <input
                id="nexus-live-image-alt"
                type="text"
                value={altDraft}
                onChange={(event) => {
                  const value = event.target.value;
                  setAltDraft(value);
                  editImage("alt", value);
                }}
                onBlur={() => setRevision(v => v + 1)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px",
                  marginBottom: "14px",
                  border: "1px solid #aaa",
                  borderRadius: "5px",
                }}
              />

              <label
                htmlFor="nexus-live-image-caption"
                style={{
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                キャプション
              </label>

              <input
                id="nexus-live-image-caption"
                type="text"
                value={captionDraft}
                onChange={(event) => {
                  const value = event.target.value;
                  setCaptionDraft(value);
                  editImage("caption", value);
                }}
                onBlur={() => setRevision(v => v + 1)}
                placeholder="写真の下に表示する文章"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px",
                  border: "1px solid #aaa",
                  borderRadius: "5px",
                }}
              />

              <figure style={{
                margin: "14px 0 0",
                textAlign: "center",
              }}>
                <img
                  src={imageUrl}
                  alt={altDraft}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "180px",
                    objectFit: "contain",
                    margin: "0 auto",
                  }}
                />
                {captionDraft && (
                  <figcaption style={{
                    fontSize: "12px",
                    color: "#777",
                    marginTop: "6px",
                    overflowWrap: "anywhere",
                  }}>
                    {captionDraft}
                  </figcaption>
                )}
              </figure>
            </div>
          )}

          <p style={{
            fontSize: "12px",
            margin: "12px 0 0",
          }}>
            入力と同時に本文データへ反映されます。
            写真ごとの保存は不要です。
            最後に記事全体をSaveしてください。
          </p>

          {imageError && (
            <p role="alert" style={{ color: "#c62828" }}>
              {imageError}
            </p>
          )}
        </section>
      )}

      <BlogQuoteSourceEditor {...props} input={safeInput} onCommit={() => setRevision(v => v + 1)} />
      <MdxFieldPlugin.Component key={revision} {...props} input={safeInput} />
    </div>
  );
}
