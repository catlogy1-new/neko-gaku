import React from "react";
import { MdxFieldPlugin } from "tinacms";
import { parseMDX } from "@tinacms/mdx";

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

export default function BlogBodyPasteField(props: any) {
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

      props.input.onChange({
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

      props.input.onChange({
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

      <MdxFieldPlugin.Component key={revision} {...props} />
    </div>
  );
}
