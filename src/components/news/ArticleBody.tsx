import { Fragment, type ReactNode } from "react";
import type { ArticleNode } from '@/lib/cms/content';
type Node = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type?: string; attrs?: Record<string, unknown> }[];
  content?: Node[];
};
export function ArticleBody({ blocks }: { blocks: ArticleNode[] }) {
  function render(node: Node, key: string, depth = 0): ReactNode {
    if (depth > 20 || !node || typeof node !== "object") return null;
    const children = node.content?.map((child, index) =>
      render(child, `${key}-${index}`, depth + 1),
    );
    if (node.type === "text") {
      let value: ReactNode = typeof node.text === "string" ? node.text : "";
      for (const [index, mark] of (node.marks ?? []).entries()) {
        const id = `${key}-mark-${index}`;
        if (mark.type === "bold") value = <strong key={id}>{value}</strong>;
        if (mark.type === "italic") value = <em key={id}>{value}</em>;
        if (mark.type === "underline") value = <u key={id}>{value}</u>;
        if (mark.type === "strike") value = <s key={id}>{value}</s>;
        if (mark.type === "code") value = <code key={id}>{value}</code>;
        if (
          mark.type === "link" &&
          typeof mark.attrs?.["href"] === "string" &&
          mark.attrs["href"].startsWith("https://")
        )
          value = (
            <a
              key={id}
              href={mark.attrs["href"]}
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              {value}
            </a>
          );
      }
      return <Fragment key={key}>{value}</Fragment>;
    }
    switch (node.type) {
      case "paragraph":
        return (
          <p key={key} className="mb-5">
            {children}
          </p>
        );
      case "heading":
        return Number(node.attrs?.["level"]) > 2 ? (
          <h3 key={key} className="mb-4 mt-7 text-xl font-bold">
            {children}
          </h3>
        ) : (
          <h2 key={key} className="mb-4 mt-8 text-2xl font-bold">
            {children}
          </h2>
        );
      case "bulletList":
        return (
          <ul key={key} className="mb-5 list-disc space-y-2 pl-6">
            {children}
          </ul>
        );
      case "orderedList":
        return (
          <ol key={key} className="mb-5 list-decimal space-y-2 pl-6">
            {children}
          </ol>
        );
      case "listItem":
        return <li key={key}>{children}</li>;
      case "blockquote":
        return (
          <blockquote key={key} className="my-6 border-l-4 border-primary pl-5 italic">
            {children}
          </blockquote>
        );
      case "hardBreak":
        return <br key={key} />;
      case "horizontalRule":
        return <hr key={key} className="my-8 border-border" />;
      case "image": {
        const src = node.attrs?.["src"];
        if (typeof src !== "string" || !src.startsWith("https://res.cloudinary.com/")) return null;
        return (
          <figure key={key} className="my-7">
            <img
              src={src}
              alt={String(node.attrs?.["alt"] ?? "")}
              loading="lazy"
              className="max-h-[600px] w-full object-contain"
            />
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {String(node.attrs?.["caption"] ?? "")}
              {node.attrs?.["credit"] ? ` · ${String(node.attrs["credit"])}` : ""}
            </figcaption>
          </figure>
        );
      }
      default:
        return null;
    }
  }
  return <>{blocks.map((node, index) => render(node as Node, String(index)))}</>;
}
