// TinaCMS MDX highlights rendered inside Blog Markdown files only.
export function rehypeBlogMark() {
  return (tree, file) => {
    const path = String(
      file?.path || file?.history?.[0] || ""
    ).replace(/\\/g, "/");

    if (!/(^|\/)src\/content\/blog\/.*\.md$/.test(path)) {
      return;
    }

    function visit(parent) {
      if (!Array.isArray(parent?.children)) return;
      if (parent.tagName === "pre" || parent.tagName === "code") {
        return;
      }

      const result = [];

      for (const node of parent.children) {
        if (node.type !== "text") {
          visit(node);
          result.push(node);
          continue;
        }

        const value = String(node.value || "");
        const regex =
          /<mark\s+style=\{\{\s*backgroundColor:\s*["'“](#[0-9a-fA-F]{3,8})["'”]\s*\}\}\s*>([^<]*)(?:<\/mark>)?/g;

        let last = 0;
        let matched = false;

        for (const match of value.matchAll(regex)) {
          matched = true;

          if (match.index > last) {
            result.push({
              type: "text",
              value: value.slice(last, match.index)
            });
          }

          result.push({
            type: "element",
            tagName: "mark",
            properties: {
              style:
                `background-color: ${match[1]}; color: #151515`
            },
            children: [{
              type: "text",
              value: match[2]
            }]
          });

          last = match.index + match[0].length;
        }

        if (!matched) {
          result.push(node);
        } else if (last < value.length) {
          result.push({
            type: "text",
            value: value.slice(last)
          });
        }
      }

      parent.children = result;
    }

    visit(tree);

    // NEKOGAKU_REMOVE_STRAY_CODE_PREFIX
    // Remove TinaCMS stray quote/backticks immediately before
    // inline code or a link containing inline code.
    function cleanCodePrefixes(node) {
      if (!node || typeof node !== "object") return;

      if (
        node.tagName === "pre" ||
        node.tagName === "code"
      ) return;

      if (
        node.tagName === "p" &&
        Array.isArray(node.children)
      ) {
        const children = node.children;

        for (let i = 0; i + 1 < children.length; i++) {
          const before = children[i];
          const next = children[i + 1];

          const inlineCode =
            next?.type === "element" &&
            (
              next.tagName === "code" ||
              (
                next.tagName === "a" &&
                next.children?.some(
                  child =>
                    child.type === "element" &&
                    child.tagName === "code"
                )
              )
            );

          if (
            inlineCode &&
            before?.type === "text" &&
            /^\s*(?:``|“|”)\s*$/.test(before.value)
          ) {
            before.value = "";
          }
        }

        node.children = children.filter(
          child =>
            child.type !== "text" ||
            child.value !== ""
        );
      }

      for (const child of node.children ?? []) {
        cleanCodePrefixes(child);
      }
    }

    cleanCodePrefixes(tree);
  };
}
