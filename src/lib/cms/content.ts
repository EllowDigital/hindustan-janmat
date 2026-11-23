import { z } from "zod";
export type ArticleNode = {
  type: string;
  text?: string;
  attrs?: Record<string, string | number | boolean | null>;
  marks?: { type: string; attrs?: Record<string, string | number | boolean | null> }[];
  content?: ArticleNode[];
};
const nodeTypes = [
  "paragraph",
  "heading",
  "text",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "hardBreak",
  "horizontalRule",
  "image",
];
export function validateContent(blocks: Record<string, unknown>[]) {
  const media = new Set<string>();
  let count = 0;
  function walk(node: Record<string, unknown>, depth: number) {
    if (!node || typeof node !== "object" || Array.isArray(node))
      throw new Error("Unsupported article content.");
    if (++count > 4000 || depth > 20 || !nodeTypes.includes(String(node["type"])))
      throw new Error("Unsupported article content.");
    if (
      node["text"] !== undefined &&
      (typeof node["text"] !== "string" || node["text"].length > 50000)
    )
      throw new Error("Invalid text.");
    const attrs = node["attrs"] as Record<string, unknown> | undefined;
    if (node["type"] === "image") {
      const id = z.string().uuid().parse(attrs?.["mediaId"]);
      media.add(id);
      if (
        typeof attrs?.["src"] !== "string" ||
        !attrs["src"].startsWith("https://res.cloudinary.com/")
      )
        throw new Error("Use a selected Cloudinary image.");
    }
    if (Array.isArray(node["marks"]))
      for (const mark of node["marks"]) {
        if (!mark || !["bold", "italic", "underline", "strike", "code", "link"].includes(mark.type))
          throw new Error("Unsupported formatting.");
        if (mark.type === "link" && !/^https:\/\//.test(mark.attrs?.href ?? ""))
          throw new Error("Links must use HTTPS.");
      }
    if (Array.isArray(node["content"])) for (const child of node["content"]) walk(child, depth + 1);
  }
  blocks.forEach((block) => walk(block, 0));
  return [...media];
}
