import { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import Youtube from '@tiptap/extension-youtube'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Table as TableIcon,
  FileCode,
  Quote,
  Lightbulb,
  AlertCircle,
  Image as ImageIcon,
  Video,
  Code,
  Undo2,
  Redo2,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { sanitizeWordPastedHtml } from '../../../lib/wordPasteSanitizer'

export interface RichTextEditorHandle {
  insertHtml: (html: string) => void
  insertImage: (url: string, alt?: string, caption?: string) => void
  insertVideo: (url: string) => void
}

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  onRequestInsertImage: () => void
  onRequestInsertVideo: () => void
  isFullscreen?: boolean
  onToggleFullscreen?: () => void
  minHeightClass?: string
}

export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(
  function RichTextEditor(
    {
      value,
      onChange,
      onRequestInsertImage,
      onRequestInsertVideo,
      isFullscreen = false,
      onToggleFullscreen,
      minHeightClass = 'min-h-[460px]',
    },
    ref,
  ) {
    const [showSource, setShowSource] = useState(false)

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          heading: { levels: [2, 3] },
          link: { openOnClick: false },
        }),
        Image.configure({
          HTMLAttributes: {
            style: 'max-width: 100%; height: auto; border-radius: 8px; display: block; margin: 16px auto;',
          },
        }),
        TextAlign.configure({
          types: ['heading', 'paragraph'],
        }),
        Table.configure({
          resizable: false,
          HTMLAttributes: {
            class: 'comparison-table',
          },
        }),
        TableRow,
        TableHeader,
        TableCell,
        Youtube.configure({
          width: 640,
          height: 360,
          nocookie: true,
        }),
      ],
      content: value || '',
      editorProps: {
        attributes: {
          class: `article-preview outline-none px-4 py-4 ${minHeightClass} max-w-none`,
        },
        transformPastedHTML(html) {
          return sanitizeWordPastedHtml(html)
        },
      },
      onUpdate: ({ editor: ed }) => {
        onChange(ed.getHTML())
      },
    })

    // Sync external value (loading post, switching VI/EN, inserting template, restoring draft)
    useEffect(() => {
      if (!editor) return
      const currentHtml = editor.getHTML()
      const incoming = value || ''
      if (incoming !== currentHtml) {
        editor.commands.setContent(incoming, { emitUpdate: false })
      }
    }, [value, editor])

    useImperativeHandle(
      ref,
      () => ({
        insertHtml(html: string) {
          if (!editor) return
          editor.chain().focus().insertContent(html).run()
        },
        insertImage(url: string, alt?: string, caption?: string) {
          if (!editor) return
          if (caption?.trim()) {
            const figureHtml = `<figure style="margin: 24px 0; border-radius: 12px; overflow: hidden; background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px;"><img src="${url}" alt="${alt || 'Hình ảnh minh họa'}" style="width: 100%; border-radius: 8px; display: block;" /><figcaption style="font-size: 13.5px; color: #64748B; text-align: center; margin-top: 8px; font-style: italic;">${caption.trim()}</figcaption></figure><p></p>`
            editor.chain().focus().insertContent(figureHtml).run()
          } else {
            editor.chain().focus().setImage({ src: url, alt: alt || 'Hình ảnh minh họa' }).run()
          }
        },
        insertVideo(url: string) {
          if (!editor) return
          const trimmed = url.trim()
          const isYoutube = /youtube\.com|youtu\.be/i.test(trimmed)
          if (isYoutube) {
            editor.chain().focus().setYoutubeVideo({ src: trimmed }).run()
          } else {
            const videoHtml = `<div class="video-embed-wrap"><video controls preload="metadata" src="${trimmed}"></video></div><p></p>`
            editor.chain().focus().insertContent(videoHtml).run()
          }
        },
      }),
      [editor],
    )

    if (!editor) return null

    const btnClass = (active: boolean) =>
      `p-1.5 rounded text-xs font-semibold transition-colors ${
        active
          ? 'bg-[#FA520F] text-white'
          : 'text-[#4A4A4A] hover:bg-[#EAEAEA]'
      }`

    return (
      <div className="flex flex-col flex-1">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-[#FAFAFA] border-b border-[#EDEDED]">
          <button
            type="button"
            title="Tiêu đề H2 (Mục lớn)"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`px-2 py-1 rounded text-xs font-bold ${
              editor.isActive('heading', { level: 2 })
                ? 'bg-[#FA520F] text-white'
                : 'text-[#4A4A4A] hover:bg-[#EAEAEA]'
            }`}
          >
            H2
          </button>
          <button
            type="button"
            title="Tiêu đề H3 (Mục nhỏ)"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`px-2 py-1 rounded text-xs font-bold ${
              editor.isActive('heading', { level: 3 })
                ? 'bg-[#FA520F] text-white'
                : 'text-[#4A4A4A] hover:bg-[#EAEAEA]'
            }`}
          >
            H3
          </button>

          <div className="h-4 w-px bg-[#E0E0E0] mx-0.5" />

          <button
            type="button"
            title="In đậm (Ctrl+B)"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btnClass(editor.isActive('bold'))}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="In nghiêng (Ctrl+I)"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btnClass(editor.isActive('italic'))}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Gạch chân (Ctrl+U)"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={btnClass(editor.isActive('underline'))}
          >
            <UnderlineIcon className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#E0E0E0] mx-0.5" />

          <button
            type="button"
            title="Căn trái"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={btnClass(editor.isActive({ textAlign: 'left' }))}
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Căn giữa"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={btnClass(editor.isActive({ textAlign: 'center' }))}
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Căn phải"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={btnClass(editor.isActive({ textAlign: 'right' }))}
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#E0E0E0] mx-0.5" />

          <button
            type="button"
            title="Danh sách chấm tròn"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btnClass(editor.isActive('bulletList'))}
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Danh sách đánh số"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btnClass(editor.isActive('orderedList'))}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Trích dẫn"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={btnClass(editor.isActive('blockquote'))}
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Khối Code / Cấu hình DNS"
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={btnClass(editor.isActive('codeBlock'))}
          >
            <FileCode className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Chèn bảng (3x3)"
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
            className={btnClass(editor.isActive('table'))}
          >
            <TableIcon className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#E0E0E0] mx-0.5" />

          <button
            type="button"
            title="Chèn hộp Lời khuyên (Tip)"
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertContent(
                  '<div class="callout callout-tip"><div class="callout-icon"><i class="fa-solid fa-lightbulb"></i></div><div class="callout-body"><strong>Lời khuyên:</strong> Nội dung tư vấn thực tế...</div></div><p></p>',
                )
                .run()
            }
            className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1 border border-emerald-200"
          >
            <Lightbulb className="w-3 h-3 text-emerald-600" /> Tip
          </button>
          <button
            type="button"
            title="Chèn hộp Cảnh báo"
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertContent(
                  '<div class="callout callout-warning"><div class="callout-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div class="callout-body"><strong>Cảnh báo:</strong> Lưu ý kỹ thuật quan trọng...</div></div><p></p>',
                )
                .run()
            }
            className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold flex items-center gap-1 border border-amber-200"
          >
            <AlertCircle className="w-3 h-3 text-amber-600" /> Cảnh báo
          </button>

          <button
            type="button"
            title="Chèn ảnh minh họa (Cloudinary)"
            onClick={onRequestInsertImage}
            className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1 border border-blue-200"
          >
            <ImageIcon className="w-3.5 h-3.5 text-blue-600" /> Ảnh
          </button>
          <button
            type="button"
            title="Chèn Video (YouTube / MP4)"
            onClick={onRequestInsertVideo}
            className="px-2 py-1 rounded bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold flex items-center gap-1 border border-purple-200"
          >
            <Video className="w-3.5 h-3.5 text-purple-600" /> Video
          </button>

          <div className="h-4 w-px bg-[#E0E0E0] mx-0.5" />

          <button
            type="button"
            title="Hoàn tác (Ctrl+Z)"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="p-1.5 rounded text-[#4A4A4A] hover:bg-[#EAEAEA] disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Làm lại (Ctrl+Y)"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="p-1.5 rounded text-[#4A4A4A] hover:bg-[#EAEAEA] disabled:opacity-40"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title={showSource ? 'Quay lại chế độ trực quan (Word)' : 'Xem / Sửa mã HTML thô'}
            onClick={() => setShowSource((s) => !s)}
            className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ml-auto ${
              showSource
                ? 'bg-[#1F1F1F] text-white'
                : 'bg-white border border-[#E0E0E0] text-[#4A4A4A] hover:bg-[#F4F4F5]'
            }`}
          >
            <Code className="w-3.5 h-3.5" /> {showSource ? 'Trực quan' : 'HTML'}
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1.5 rounded hover:bg-[#EAEAEA] text-[#6A6A6A] hover:text-[#1F1F1F]"
              title={isFullscreen ? 'Thu nhỏ (Esc)' : 'Mở rộng toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Helpful Word Paste Banner */}
        <div className="px-3.5 py-1.5 bg-indigo-50/70 border-b border-indigo-100 text-[11px] text-indigo-800 flex items-center justify-between gap-2">
          <span>
            💡 <strong>Mẹo đăng bài nhanh:</strong> Copy toàn bộ bài từ <strong>Microsoft Word</strong> rồi dán (<code>Ctrl+V</code>) trực tiếp vào đây — định dạng tiêu đề, đậm/nghiêng, danh sách, bảng sẽ được giữ nguyên &amp; làm sạch rác tự động.
          </span>
        </div>

        {/* Editor Surface */}
        {showSource ? (
          <textarea
            rows={20}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full flex-1 font-mono text-xs sm:text-sm leading-relaxed p-4 outline-none bg-[#FCFCFD] resize-y"
            placeholder="Mã HTML bài viết..."
          />
        ) : (
          <div className="bg-white flex-1 overflow-y-auto max-h-[650px]">
            <EditorContent editor={editor} />
          </div>
        )}
      </div>
    )
  },
)
