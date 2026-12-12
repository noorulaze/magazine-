"use client";

import React, { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
  AlignRight,
  AlignCenter,
  AlignLeft,
  ImagePlus,
  Link2,
  Undo2,
  Redo2,
  Feather,
  AlertCircle,
  X,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      ImageExtension.configure({
        HTMLAttributes: {
          class: "rounded-xl border border-[#D5BE94]",
        },
      }),
      LinkExtension.configure({
        openOnClick: false,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder: "ابدأ بكتابة النص العربي هنا... يمكنك إضافة عناوين واقتباسات وصور.",
      }),
    ],
    content: value,
    onUpdate: ({ editor: ed }: { editor: { getHTML: () => string } }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.url) {
        editor.chain().focus().setImage({ src: data.url, alt: file.name }).run();
      } else {
        setUploadError(
          data?.error || "تعذر رفع الصورة. تأكد من صيغة الصورة وحجمها."
        );
      }
    } catch {
      setUploadError("تعذر الاتصال بالخادم أثناء رفع الصورة.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSetLink() {
    if (!editor) return;
    setUploadError(null);
    const prev = editor.getAttributes("link").href || "";
    const rawUrl = window.prompt("أدخل الرابط:", prev);
    if (rawUrl === null) return;
    const url = rawUrl.trim();
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|\/|mailto:)/i.test(url)) {
      setUploadError("يرجى إدخال رابط يبدأ بـ https:// أو /.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function insertPoetryLines() {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertContent(
        `<blockquote><p>صدر البيت الأول هنا — عجز البيت الأول هنا</p><p>صدر البيت الثاني هنا — عجز البيت الثاني هنا</p></blockquote>`
      )
      .run();
  }

  if (!editor) {
    return (
      <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-4 min-h-[380px] text-sm text-[#6A5F55]">
        جاري تهيئة المحرر...
      </div>
    );
  }

  const btnClass = (active: boolean) =>
    `p-2 rounded-lg border text-xs transition-colors flex items-center gap-1 ${
      active
        ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
        : "bg-[#FAF6EF] border-[#D5BE94] text-[#282421] hover:border-[#76232C]"
    }`;

  return (
    <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 p-2.5 border-b border-[#D5BE94] bg-[#EFE2D1]/60">
        <button
          type="button"
          title="غامق"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnClass(editor.isActive("bold"))}
        >
          <Bold className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="مائل"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnClass(editor.isActive("italic"))}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="عنوان رئيسي"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={btnClass(editor.isActive("heading", { level: 2 }))}
        >
          <Heading2 className="w-3.5 h-3.5" />
          <span>عنوان</span>
        </button>

        <button
          type="button"
          title="عنوان فرعي"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={btnClass(editor.isActive("heading", { level: 3 }))}
        >
          <Heading3 className="w-3.5 h-3.5" />
          <span>فرعي</span>
        </button>

        <button
          type="button"
          title="اقتباس"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnClass(editor.isActive("blockquote"))}
        >
          <Quote className="w-3.5 h-3.5" />
          <span>اقتباس</span>
        </button>

        <button
          type="button"
          title="قائمة نقطية"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnClass(editor.isActive("bulletList"))}
        >
          <List className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="قائمة مرقمة"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnClass(editor.isActive("orderedList"))}
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-5 bg-[#D9C9B5] mx-1" />

        <button
          type="button"
          title="محاذاة لليمين"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={btnClass(editor.isActive({ textAlign: "right" }))}
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="توسيط"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={btnClass(editor.isActive({ textAlign: "center" }))}
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="محاذاة لليسار"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={btnClass(editor.isActive({ textAlign: "left" }))}
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-5 bg-[#D9C9B5] mx-1" />

        <button
          type="button"
          title="إدراج رابط"
          onClick={handleSetLink}
          className={btnClass(editor.isActive("link"))}
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="إدراج صورة"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className={btnClass(false)}
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{uploading ? "جاري الرفع..." : "صورة"}</span>
        </button>

        <button
          type="button"
          title="إدراج أبيات شعرية"
          onClick={insertPoetryLines}
          className={btnClass(false)}
        >
          <Feather className="w-3.5 h-3.5" />
          <span>أبيات</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        <div className="mr-auto flex items-center gap-1">
          <button
            type="button"
            title="تراجع"
            onClick={() => editor.chain().focus().undo().run()}
            className={btnClass(false)}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="إعادة"
            onClick={() => editor.chain().focus().redo().run()}
            className={btnClass(false)}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Feedback Bar */}
      {uploadError && (
        <div
          role="alert"
          className="px-4 py-2 bg-[#76232C]/10 border-b border-[#76232C]/25 text-xs font-bold text-[#76232C] flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </span>
          <button
            type="button"
            aria-label="إغلاق التنبيه"
            onClick={() => setUploadError(null)}
            className="p-0.5 rounded hover:bg-[#76232C]/15"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Editor Surface */}
      <div className="p-4 sm:p-6 bg-[#F8EBDD]/45">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
