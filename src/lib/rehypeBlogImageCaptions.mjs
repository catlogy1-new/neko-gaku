/*
 * Render captioned Markdown images as semantic figures.
 * Only Blog Markdown files are modified.
 */
export function rehypeBlogImageCaptions() {
  return (tree, file) => {
    const path = String(
      file?.path || file?.history?.[0] || ""
    ).replace(/\\/g, "/");

    const normalizedPath = path.startsWith("/")
      ? path
      : "/" + path;

    const isBlogMarkdown =
      normalizedPath.includes("/src/content/blog/") &&
      (normalizedPath.endsWith(".md") ||
       normalizedPath.endsWith(".mdx"));

    if (!isBlogMarkdown) return;

    function transform(parent) {
      if (!Array.isArray(parent?.children)) return;

      parent.children = parent.children.map((node) => {
        if (
          node?.type === "element" &&
          node.tagName === "p" &&
          Array.isArray(node.children)
        ) {
          const contents = node.children.filter(
            (child) =>
              child.type !== "text" ||
              String(child.value || "").trim() !== ""
          );

          if (contents.length === 1) {
            const child = contents[0];

            const image =
              child?.tagName === "img"
                ? child
                : child?.tagName === "a" &&
                    Array.isArray(child.children) &&
                    child.children.length === 1 &&
                    child.children[0]?.tagName === "img"
                  ? child.children[0]
                  : null;

            const caption =
              typeof image?.properties?.title === "string"
                ? image.properties.title.trim()
                : "";

            if (caption) {
              return {
                type: "element",
                tagName: "figure",
                properties: {
                  className: ["nexus-captioned-blog-image"],
                },
                children: [
                  child,
                  {
                    type: "element",
                    tagName: "figcaption",
                    properties: {
                      className: [
                        "nexus-captioned-blog-image-text",
                      ],
                    },
                    children: [
                      { type: "text", value: caption },
                    ],
                  },
                ],
              };
            }
          }
        }

        transform(node);
        return node;
      });
    }

    transform(tree);
  };
}
