/**
 * Keep hashtag-only content as ordinary body text.
 * Leave headings, prose, normal links and other formatting untouched.
 */
const HASHTAGS_ONLY = /^#[^\s#]+(?:\s*#[^\s#]+)*$/u;

function textOf(node: any): string {
  if (typeof node?.text === "string") return node.text;
  if (!Array.isArray(node?.children)) return "";
  return node.children.map(textOf).join("");
}

function isTextOnly(node: any): boolean {
  if (typeof node?.text === "string") return true;
  if (["br", "break", "softbreak", "hardbreak"].includes(node?.type)) {
    return true;
  }
  return (
    Array.isArray(node?.children) &&
    node.children.every(isTextOnly)
  );
}

function plainLeaves(node: any): any[] {
  if (typeof node?.text === "string") {
    return [{ text: node.text }];
  }
  if (["br", "break", "softbreak", "hardbreak"].includes(node?.type)) {
    return [node];
  }
  return Array.isArray(node?.children)
    ? node.children.flatMap(plainLeaves)
    : [];
}

const marks = [
  "bold",
  "italic",
  "strikethrough",
  "underline",
  "highlight",
  "textColor",
  "color",
];

function cleanNode(node: any): any {
  if (!node || typeof node !== "object") return node;

  if (
    typeof node.text === "string" &&
    HASHTAGS_ONLY.test(node.text.trim()) &&
    marks.some((mark) => mark in node)
  ) {
    const next = { ...node };
    for (const mark of marks) delete next[mark];
    return next;
  }

  if (!Array.isArray(node.children)) return node;

  let changed = false;
  const nextChildren: any[] = [];

  for (const child of node.children) {
    if (
      (child?.type === "a" || child?.type === "link") &&
      Array.isArray(child.children) &&
      isTextOnly(child) &&
      HASHTAGS_ONLY.test(textOf(child).trim())
    ) {
      nextChildren.push(...plainLeaves(child));
      changed = true;
      continue;
    }

    const cleaned = cleanNode(child);
    if (cleaned !== child) changed = true;
    nextChildren.push(cleaned);
  }

  return changed ? { ...node, children: nextChildren } : node;
}

export function normalizeBlogHashtags(value: any): any {
  return cleanNode(value);
}
