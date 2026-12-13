/**
 * wordPasteSanitizer.ts
 * Làm sạch HTML rác từ Microsoft Word / Google Docs khi người dùng Ctrl+V vào trình soạn thảo,
 * giữ lại cấu trúc semantic (H2/H3, B/I/U, danh sách, bảng, liên kết, căn lề) để hiển thị đồng nhất trên web.
 */

const ALLOWED_CLASSES = new Set([
  'lead',
  'step-list',
  'callout',
  'callout-tip',
  'callout-warning',
  'callout-info',
  'callout-icon',
  'callout-body',
  'table-responsive',
  'comparison-table',
])

export function sanitizeWordPastedHtml(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return ''

  // 1. Loại bỏ comment điều kiện của Office (<!--[if gte mso 9]>...<![endif]-->) và thẻ <xml>/<style>
  const stripped = rawHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<xml[\s\S]*?<\/xml>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<o:p>\s*<\/o:p>/gi, '')
    .replace(/<\/?o:p>/gi, '')

  const parser = new DOMParser()
  const doc = parser.parseFromString(stripped, 'text/html')
  const body = doc.body
  if (!body) return stripped

  // 2. Xóa các thẻ meta/link/script/colgroup thừa
  body.querySelectorAll('meta, link, script, colgroup, col').forEach((el) => el.remove())

  // 3. Hạ <h1> từ Word xuống <h2> để tránh trùng H1 tiêu đề bài viết và chuẩn mục lục TOC
  body.querySelectorAll('h1').forEach((h1) => {
    const h2 = doc.createElement('h2')
    h2.innerHTML = h1.innerHTML
    h1.replaceWith(h2)
  })

  // 4. Loại bỏ ảnh cục bộ file:/// hoặc data:image tạm của Word
  body.querySelectorAll('img').forEach((img) => {
    const src = (img.getAttribute('src') || '').trim()
    if (!src || src.startsWith('file://') || src.startsWith('data:image')) {
      img.remove()
    } else {
      img.removeAttribute('width')
      img.removeAttribute('height')
      img.removeAttribute('style')
    }
  })

  // 5. Chuẩn hóa thuộc tính class, style, và kích thước bảng
  body.querySelectorAll('*').forEach((el) => {
    // Giữ lại text-align hợp lệ nếu có
    const htmlEl = el as HTMLElement
    const textAlign = htmlEl.style?.textAlign
    el.removeAttribute('style')
    if (textAlign && ['center', 'right', 'justify'].includes(textAlign)) {
      htmlEl.style.textAlign = textAlign
    }

    // Lọc class rác (MsoNormal, MsoListParagraph...)
    const cls = el.getAttribute('class')
    if (cls) {
      const kept = cls
        .split(/\s+/)
        .filter((c) => ALLOWED_CLASSES.has(c))
      if (kept.length > 0) {
        el.setAttribute('class', kept.join(' '))
      } else {
        el.removeAttribute('class')
      }
    }

    // Xóa các thuộc tính cố định chiều rộng của Word trên table/cell
    if (['TABLE', 'TR', 'TD', 'TH', 'TBODY', 'THEAD'].includes(el.tagName)) {
      el.removeAttribute('width')
      el.removeAttribute('height')
      el.removeAttribute('border')
      el.removeAttribute('cellspacing')
      el.removeAttribute('cellpadding')
      el.removeAttribute('valign')
      el.removeAttribute('bgcolor')
    }

    // Xóa thẻ lang/align cũ
    el.removeAttribute('lang')
    if (el.tagName !== 'TABLE') {
      el.removeAttribute('align')
    }
  })

  // 6. Unwrap các thẻ <font> hoặc <span> không có thuộc tính
  body.querySelectorAll('font, span').forEach((el) => {
    if (el.attributes.length === 0) {
      el.replaceWith(...Array.from(el.childNodes))
    }
  })

  // 7. Loại bỏ thẻ <hr> thừa và đoạn <p> rỗng hoặc chỉ chứa ký tự gạch ngang/phân cách thừa (-, –, —, _, *)
  body.querySelectorAll('hr').forEach((hr) => hr.remove())
  body.querySelectorAll('p').forEach((p) => {
    const text = (p.textContent || '').replace(/\u00a0/g, '').trim()
    const hasMedia = p.querySelector('img, br, iframe, video')
    const isStraySeparator = /^[-–—_*•·\s]+$/.test(text)
    if ((!text || isStraySeparator) && !hasMedia) {
      p.remove()
    }
  })

  return body.innerHTML
}
