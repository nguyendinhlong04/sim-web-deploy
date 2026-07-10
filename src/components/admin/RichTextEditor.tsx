"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import ImageExt from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { useEffect, useCallback, useState, useRef } from "react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  Heading1,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Palette,
  Table as TableIcon,
  Quote,
  Minus,
  Undo2,
  Redo2,
  ChevronDown,
  Plus,
  Trash2,
  Columns3,
  Rows3,
  RemoveFormatting,
  ImageIcon,
  Youtube as YoutubeIcon,
  Highlighter,
  Upload,
} from "lucide-react";

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
};

const COLORS = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7",
  "#dc2626", "#ea580c", "#d97706", "#ca8a04", "#65a30d",
  "#16a34a", "#0d9488", "#0284c7", "#2563eb", "#7c3aed",
  "#9333ea", "#c026d3", "#db2777", "#e11d48", "#f43f5e",
];

const HIGHLIGHT_COLORS = [
  "#fef08a", "#bbf7d0", "#bfdbfe", "#e9d5ff", "#fecaca",
  "#fed7aa", "#d1fae5", "#dbeafe", "#fce7f3", "#f5f5f4",
];

function ToolbarBtn({
  onClick,
  active = false,
  disabled = false,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`relative flex h-8 w-8 items-center justify-center rounded-md transition-colors
        ${active ? "bg-[#EFF6FF] text-accent" : "text-ink-2 hover:bg-[#F2F4F7] hover:text-[#0E1116]"}
        ${disabled ? "cursor-not-allowed opacity-40" : ""}
      `}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="mx-0.5 h-6 w-px bg-[#ECEEF2]" />;
}

function Dropdown({
  trigger,
  open,
  onToggle,
  children,
  width = "w-48",
}: {
  trigger: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  width?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onToggle();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, onToggle]);

  return (
    <div ref={ref} className="relative">
      {trigger}
      {open && (
        <div
          className={`absolute left-0 top-full z-50 mt-1 ${width} rounded-lg border border-[#E9EBF0] bg-white py-1 shadow-[0_20px_44px_-18px_rgba(16,24,40,.28)]`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "",
  minHeight = "120px",
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        // StarterKit v3 bundles Link + Underline; disable them so our
        // explicitly-configured versions below aren't registered twice.
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: "text-blue-600 underline" },
      }),
      TextStyle,
      Color,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      ImageExt.configure({
        HTMLAttributes: { class: "rounded-lg max-w-full" },
      }),
      Youtube.configure({
        HTMLAttributes: { class: "w-full aspect-video rounded-lg" },
        width: 640,
        height: 360,
      }),
      Highlight.configure({
        multicolor: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none px-4 py-3",
        style: `min-height: ${minHeight}`,
      },
    },
    onUpdate: ({ editor: e }) => {
      onChange(e.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  const { t } = useAdminLocale();
  const [headingOpen, setHeadingOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const closeAll = useCallback(() => {
    setHeadingOpen(false);
    setColorOpen(false);
    setTableOpen(false);
    setHighlightOpen(false);
  }, []);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("URL", previousUrl);
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  const handleImageUpload = useCallback(async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.url && editor) {
          editor.chain().focus().setImage({ src: data.url }).run();
        }
      }
    } catch { /* ignore */ }
    setUploading(false);
    setImageModalOpen(false);
  }, [editor]);

  const insertImageUrl = useCallback(() => {
    if (!editor || !imageUrl) return;
    editor.chain().focus().setImage({ src: imageUrl }).run();
    setImageUrl("");
    setImageModalOpen(false);
  }, [editor, imageUrl]);

  const insertVideo = useCallback(() => {
    if (!editor || !videoUrl) return;
    editor.chain().focus().setYoutubeVideo({ src: videoUrl }).run();
    setVideoUrl("");
    setVideoModalOpen(false);
  }, [editor, videoUrl]);

  if (!editor) return null;

  const headingLabel = editor.isActive("heading", { level: 1 })
    ? t("richTextEditor.heading1")
    : editor.isActive("heading", { level: 2 })
      ? t("richTextEditor.heading2")
      : editor.isActive("heading", { level: 3 })
        ? t("richTextEditor.heading3")
        : t("richTextEditor.normalText");

  const ICON = 16;
  const chars = editor.storage.characterCount.characters();
  const words = editor.storage.characterCount.words();

  return (
    <div className="overflow-hidden rounded-[10px] border border-[#E2E5EA] bg-white focus-within:border-accent focus-within:ring-1 focus-within:ring-accent/25">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-[#F0F2F5] bg-[#FAFBFC] px-1.5 py-1">
        {/* Undo / Redo */}
        <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title={t("richTextEditor.undo")}>
          <Undo2 size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title={t("richTextEditor.redo")}>
          <Redo2 size={ICON} />
        </ToolbarBtn>

        <Sep />

        {/* Text formatting */}
        <ToolbarBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title={t("richTextEditor.bold")}>
          <Bold size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title={t("richTextEditor.italic")}>
          <Italic size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title={t("richTextEditor.underline")}>
          <UnderlineIcon size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title={t("richTextEditor.strikethrough")}>
          <Strikethrough size={ICON} />
        </ToolbarBtn>

        <Sep />

        {/* Heading dropdown */}
        <Dropdown
          open={headingOpen}
          onToggle={() => { closeAll(); setHeadingOpen((p) => !p); }}
          width="w-44"
          trigger={
            <button
              type="button"
              onClick={() => { closeAll(); setHeadingOpen((p) => !p); }}
              className="flex h-8 items-center gap-1 rounded-md px-2 text-sm text-ink-2 transition-colors hover:bg-[#F2F4F7] hover:text-[#0E1116]"
              title={t("richTextEditor.heading")}
            >
              <span className="min-w-[4.5rem] text-left text-xs font-medium">{headingLabel}</span>
              <ChevronDown size={14} />
            </button>
          }
        >
          <button type="button" onClick={() => { editor.chain().focus().setParagraph().run(); setHeadingOpen(false); }}
            className={`flex w-full items-center px-3 py-1.5 text-sm transition-colors hover:bg-[#F5F6F9] ${!editor.isActive("heading") ? "font-semibold text-accent" : "text-[#3F4754]"}`}>
            {t("richTextEditor.normalText")}
          </button>
          <button type="button" onClick={() => { editor.chain().focus().toggleHeading({ level: 1 }).run(); setHeadingOpen(false); }}
            className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors hover:bg-[#F5F6F9] ${editor.isActive("heading", { level: 1 }) ? "font-semibold text-accent" : "text-[#3F4754]"}`}>
            <Heading1 size={16} /> {t("richTextEditor.heading1")}
          </button>
          <button type="button" onClick={() => { editor.chain().focus().toggleHeading({ level: 2 }).run(); setHeadingOpen(false); }}
            className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors hover:bg-[#F5F6F9] ${editor.isActive("heading", { level: 2 }) ? "font-semibold text-accent" : "text-[#3F4754]"}`}>
            <Heading2 size={16} /> {t("richTextEditor.heading2")}
          </button>
          <button type="button" onClick={() => { editor.chain().focus().toggleHeading({ level: 3 }).run(); setHeadingOpen(false); }}
            className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors hover:bg-[#F5F6F9] ${editor.isActive("heading", { level: 3 }) ? "font-semibold text-accent" : "text-[#3F4754]"}`}>
            <Heading3 size={16} /> {t("richTextEditor.heading3")}
          </button>
        </Dropdown>

        <Sep />

        {/* Alignment */}
        <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title={t("richTextEditor.alignLeft")}>
          <AlignLeft size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title={t("richTextEditor.alignCenter")}>
          <AlignCenter size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title={t("richTextEditor.alignRight")}>
          <AlignRight size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title={t("richTextEditor.justify")}>
          <AlignJustify size={ICON} />
        </ToolbarBtn>

        <Sep />

        {/* Lists */}
        <ToolbarBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title={t("richTextEditor.bulletList")}>
          <List size={ICON} />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title={t("richTextEditor.numberedList")}>
          <ListOrdered size={ICON} />
        </ToolbarBtn>

        <Sep />

        {/* Link */}
        <ToolbarBtn onClick={setLink} active={editor.isActive("link")} title={t("richTextEditor.insertLink")}>
          <LinkIcon size={ICON} />
        </ToolbarBtn>
        {editor.isActive("link") && (
          <ToolbarBtn onClick={() => editor.chain().focus().unsetLink().run()} title={t("richTextEditor.removeLink")}>
            <Unlink size={ICON} className="text-red-500" />
          </ToolbarBtn>
        )}

        {/* Image */}
        <ToolbarBtn onClick={() => setImageModalOpen(true)} title={t("richTextEditor.insertImage")}>
          <ImageIcon size={ICON} />
        </ToolbarBtn>

        {/* Video */}
        <ToolbarBtn onClick={() => setVideoModalOpen(true)} title={t("richTextEditor.embedVideo")}>
          <YoutubeIcon size={ICON} />
        </ToolbarBtn>

        {/* Blockquote */}
        <ToolbarBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title={t("richTextEditor.blockquote")}>
          <Quote size={ICON} />
        </ToolbarBtn>

        {/* Horizontal rule */}
        <ToolbarBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title={t("richTextEditor.horizontalRule")}>
          <Minus size={ICON} />
        </ToolbarBtn>

        <Sep />

        {/* Highlight dropdown */}
        <Dropdown
          open={highlightOpen}
          onToggle={() => { closeAll(); setHighlightOpen((p) => !p); }}
          width="w-[11.5rem]"
          trigger={
            <button type="button" onClick={() => { closeAll(); setHighlightOpen((p) => !p); }}
              className={`relative flex h-8 w-8 items-center justify-center rounded-md transition-colors ${editor.isActive("highlight") ? "bg-[#EFF6FF] text-accent" : "text-ink-2 hover:bg-[#F2F4F7] hover:text-[#0E1116]"}`}
              title={t("richTextEditor.highlight")}>
              <Highlighter size={ICON} />
            </button>
          }
        >
          <div className="px-2 pb-2 pt-1">
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9AA3B2]">Highlight</div>
            <div className="grid grid-cols-5 gap-1">
              {HIGHLIGHT_COLORS.map((c) => (
                <button key={c} type="button"
                  onClick={() => { editor.chain().focus().toggleHighlight({ color: c }).run(); setHighlightOpen(false); }}
                  className="h-6 w-6 rounded-md border border-[#ECEEF2] transition-all hover:scale-110 hover:shadow-md"
                  style={{ backgroundColor: c }} title={c} />
              ))}
            </div>
            <button type="button"
              onClick={() => { editor.chain().focus().unsetHighlight().run(); setHighlightOpen(false); }}
              className="mt-2 flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-3 transition-colors hover:bg-[#F5F6F9] hover:text-ink-2">
              <RemoveFormatting size={12} /> {t("richTextEditor.removeHighlight")}
            </button>
          </div>
        </Dropdown>

        {/* Color picker dropdown */}
        <Dropdown
          open={colorOpen}
          onToggle={() => { closeAll(); setColorOpen((p) => !p); }}
          width="w-[11.5rem]"
          trigger={
            <button type="button" onClick={() => { closeAll(); setColorOpen((p) => !p); }}
              className="relative flex h-8 w-8 items-center justify-center rounded-md text-ink-2 transition-colors hover:bg-[#F2F4F7] hover:text-[#0E1116]"
              title={t("richTextEditor.textColor")}>
              <Palette size={ICON} />
              <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded-full"
                style={{ backgroundColor: editor.getAttributes("textStyle").color || "#000000" }} />
            </button>
          }
        >
          <div className="px-2 pb-2 pt-1">
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9AA3B2]">Text color</div>
            <div className="grid grid-cols-5 gap-1">
              {COLORS.map((c) => (
                <button key={c} type="button"
                  onClick={() => { editor.chain().focus().setColor(c).run(); setColorOpen(false); }}
                  className="h-6 w-6 rounded-md border border-[#ECEEF2] transition-all hover:scale-110 hover:shadow-md"
                  style={{ backgroundColor: c }} title={c} />
              ))}
            </div>
            <button type="button"
              onClick={() => { editor.chain().focus().unsetColor().run(); setColorOpen(false); }}
              className="mt-2 flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-3 transition-colors hover:bg-[#F5F6F9] hover:text-ink-2">
              <RemoveFormatting size={12} /> {t("richTextEditor.resetColor")}
            </button>
          </div>
        </Dropdown>

        <Sep />

        {/* Table dropdown */}
        <Dropdown
          open={tableOpen}
          onToggle={() => { closeAll(); setTableOpen((p) => !p); }}
          width="w-52"
          trigger={
            <button type="button" onClick={() => { closeAll(); setTableOpen((p) => !p); }}
              className={`flex h-8 items-center gap-0.5 rounded-md px-1.5 transition-colors
                ${editor.isActive("table") ? "bg-[#EFF6FF] text-accent" : "text-ink-2 hover:bg-[#F2F4F7] hover:text-[#0E1116]"}`}
              title={t("richTextEditor.table")}>
              <TableIcon size={ICON} />
              <ChevronDown size={12} />
            </button>
          }
        >
          <button type="button"
            onClick={() => { editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); setTableOpen(false); }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[#3F4754] transition-colors hover:bg-[#F5F6F9]">
            <Plus size={14} /> {t("richTextEditor.insertTable")}
          </button>
          {editor.isActive("table") && (
            <>
              <div className="my-1 border-t border-[#F0F2F5]" />
              <button type="button" onClick={() => { editor.chain().focus().addColumnAfter().run(); setTableOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[#3F4754] transition-colors hover:bg-[#F5F6F9]">
                <Columns3 size={14} /> {t("richTextEditor.addColumn")}
              </button>
              <button type="button" onClick={() => { editor.chain().focus().addRowAfter().run(); setTableOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[#3F4754] transition-colors hover:bg-[#F5F6F9]">
                <Rows3 size={14} /> {t("richTextEditor.addRow")}
              </button>
              <button type="button" onClick={() => { editor.chain().focus().deleteColumn().run(); setTableOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[#3F4754] transition-colors hover:bg-[#F5F6F9]">
                <Columns3 size={14} className="text-danger/70" /> {t("richTextEditor.deleteColumn")}
              </button>
              <button type="button" onClick={() => { editor.chain().focus().deleteRow().run(); setTableOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[#3F4754] transition-colors hover:bg-[#F5F6F9]">
                <Rows3 size={14} className="text-danger/70" /> {t("richTextEditor.deleteRow")}
              </button>
              <div className="my-1 border-t border-[#F0F2F5]" />
              <button type="button" onClick={() => { editor.chain().focus().deleteTable().run(); setTableOpen(false); }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-danger transition-colors hover:bg-[#FDECEC]">
                <Trash2 size={14} /> {t("richTextEditor.deleteTable")}
              </button>
            </>
          )}
        </Dropdown>
      </div>

      {/* Editor content */}
      <EditorContent editor={editor} />

      {/* Footer with character/word count */}
      <div className="flex items-center justify-end border-t border-[#F0F2F5] bg-[#FAFBFC] px-3 py-1">
        <span className="font-mono text-[10.5px] text-[#A6AEBB]">
          {words} {t("common.words")} &middot; {chars} {t("common.characters")}
        </span>
      </div>

      {/* Image modal */}
      {imageModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(14,17,22,.4)]" onClick={() => setImageModalOpen(false)}>
          <div className="w-full max-w-md rounded-[20px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 text-[17px] font-semibold text-[#0E1116]">{t("richTextEditor.insertImage")}</h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]">{t("richTextEditor.uploadImage")}</label>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); e.target.value = ""; }} />
                <button type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex w-full items-center justify-center gap-2 rounded-[13px] border-2 border-dashed border-[#D6DAE2] px-4 py-8 text-sm text-ink-3 transition hover:border-accent hover:bg-[#F5F8FF] hover:text-accent disabled:opacity-50">
                  <Upload size={20} strokeWidth={1.7} />
                  {uploading ? t("common.uploading") : t("richTextEditor.clickToUpload")}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[#ECEEF2]" />
                <span className="text-xs text-[#A6AEBB]">{t("richTextEditor.or")}</span>
                <div className="h-px flex-1 bg-[#ECEEF2]" />
              </div>
              <div>
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]">{t("richTextEditor.imageUrl")}</label>
                <div className="flex gap-2">
                  <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-10 flex-1 rounded-[10px] border border-[#E2E5EA] px-3.5 text-[13.5px] focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/25" />
                  <button type="button" onClick={insertImageUrl} disabled={!imageUrl}
                    className="rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50">
                    {t("richTextEditor.insert")}
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => { setImageModalOpen(false); setImageUrl(""); }}
                className="rounded-[10px] border border-[#E2E5EA] px-4 py-2 text-sm font-semibold text-[#3F4754] transition hover:bg-[#F5F6F9]">
                {t("common.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(14,17,22,.4)]" onClick={() => setVideoModalOpen(false)}>
          <div className="w-full max-w-md rounded-[20px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 text-[17px] font-semibold text-[#0E1116]">{t("richTextEditor.embedVideo")}</h3>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]">{t("richTextEditor.youtubeUrl")}</label>
              <div className="flex gap-2">
                <input type="text" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="h-10 flex-1 rounded-[10px] border border-[#E2E5EA] px-3.5 text-[13.5px] focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/25" />
                <button type="button" onClick={insertVideo} disabled={!videoUrl}
                  className="rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50">
                  {t("richTextEditor.embed")}
                </button>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => { setVideoModalOpen(false); setVideoUrl(""); }}
                className="rounded-[10px] border border-[#E2E5EA] px-4 py-2 text-sm font-semibold text-[#3F4754] transition hover:bg-[#F5F6F9]">
                {t("common.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
