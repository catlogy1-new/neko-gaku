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

export default function BlogBodyPasteField(props: any) {
  const [draft, setDraft] = React.useState("");
  const [revision, setRevision] = React.useState(0);
  const [error, setError] = React.useState("");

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

      <MdxFieldPlugin.Component key={revision} {...props} />
    </div>
  );
}
