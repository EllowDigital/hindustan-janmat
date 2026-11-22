import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useEffect } from "react";
import { useState } from "react";
import { MediaLibrary } from "./MediaLibrary";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Heading2,
  Link2,
  ImagePlus,
} from "lucide-react";

export function RichEditor({
  value,
  onChange,
  readOnly = false,
}: {
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  readOnly?: boolean;
}) {
  const [mediaOpen, setMediaOpen] = useState(false);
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
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Insert image"
            aria-label="Insert image"
            onClick={() => setMediaOpen(true)}
          >
            <ImagePlus />
          </Button>
        </div>
      )}
      <EditorContent editor={editor} />
      <Dialog open={mediaOpen} onOpenChange={setMediaOpen}>
        <DialogContent className="max-h-[85vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Article body image</DialogTitle>
          </DialogHeader>
          <MediaLibrary
            imagesOnly
            onSelect={(asset) => {
              editor
                .chain()
                .focus()
                .insertContent({
                  type: "image",
                  attrs: {
                    mediaId: asset.id,
                    src: asset.url,
                    alt: asset.alt_text_hi ?? asset.alt_text_en ?? "",
                    caption: asset.caption_hi ?? asset.caption_en ?? "",
                    credit: asset.credit ?? "",
                  },
                })
                .run();
              setMediaOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
