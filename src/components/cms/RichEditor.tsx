import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Bold, Italic, Underline, List, ListOrdered, Quote, Heading2, Link2 } from "lucide-react";

export function RichEditor({
  value,
  onChange,
  readOnly = false,
}: {
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  readOnly?: boolean;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            mediaId: { default: null },
            caption: { default: "" },
            credit: { default: "" },
          };
        },
      }),
    ],
    content: value,
    immediatelyRender: false,
    editable: !readOnly,
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
    editorProps: { attributes: { class: "min-h-80 p-5 outline-none" } },
  });
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value))
      editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);
  if (!editor) return null;
  const tools = [
    { label: "Bold", icon: Bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, run: () => editor.chain().focus().toggleItalic().run() },
    {
      label: "Underline",
      icon: Underline,
      run: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Heading",
      icon: Heading2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Bullet list",
      icon: List,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Ordered list",
      icon: ListOrdered,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    { label: "Quote", icon: Quote, run: () => editor.chain().focus().toggleBlockquote().run() },
    {
      label: "Link",
      icon: Link2,
      run: () => {
        const url = window.prompt("HTTPS link");
        if (url && /^https:\/\//.test(url)) editor.chain().focus().setLink({ href: url }).run();
      },
    },
  ];
  return (
    <div className="border border-border rounded bg-background">
      {!readOnly && (
        <div className="flex flex-wrap gap-1 border-b border-border p-2">
          {tools.map((tool) => (
            <Button
              key={tool.label}
              type="button"
              variant="ghost"
              size="icon"
              title={tool.label}
              aria-label={tool.label}
              onClick={tool.run}
            >
              <tool.icon />
            </Button>
          ))}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
