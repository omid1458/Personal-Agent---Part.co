const typography = [
  'font-family', 'font-size', 'font-size-adjust', 'font-weight', 'font-style',
  'font-stretch', 'font-variant', 'font-variant-numeric', 'font-variant-ligatures',
  'font-kerning', 'font-feature-settings', 'font-variation-settings',
  'font-optical-sizing', 'font-synthesis', 'font-language-override',
  'letter-spacing', 'word-spacing', 'line-height', 'text-rendering',
  'text-transform', 'text-indent', 'tab-size', '-webkit-text-size-adjust'
]

function pixels(value: string): number {
  return Number.parseFloat(value) || 0
}

type TextField = HTMLInputElement | HTMLTextAreaElement

// At a bidi boundary a collapsed DOM range can sit on the other end of
// the run from the native input caret. Resolve shared run edges in the
// paragraph direction. Inside a reversed run use the shaped glyph position.
function visualEdge(text: Text, offset: number, caret: DOMRect, rtl: boolean, box: DOMRect) {
  const native = rtl ? caret.right : caret.left
  if (!offset) return rtl ? box.right : box.left
  const range = text.ownerDocument.createRange()
  function lineRects(start: number, end: number) {
    range.setStart(text, start)
    range.setEnd(text, end)
    const baseline = caret.top + caret.height / 2
    return Array.from(range.getClientRects()).filter(rect => rect.top <= baseline && rect.bottom >= baseline)
  }
  const before = lineRects(0, offset)
  if (!before.length) return native
  const tail = rtl ? Math.min(...before.map(r => r.left)) : Math.max(...before.map(r => r.right))
  if (offset === text.length) return tail
  const after = lineRects(offset, text.length)
  if (!after.length) return native
  const head = rtl ? Math.max(...after.map(r => r.right)) : Math.min(...after.map(r => r.left))
  return Math.abs(head - tail) < 1 ? tail : native
}

function measureCaret(input: TextField, style: CSSStyleDeclaration, width: number) {
  const multiline = input instanceof HTMLTextAreaElement
  const value = input.value
  const start = input.selectionStart ?? value.length
  const end = input.selectionEnd ?? start
  const offset = input.selectionDirection === 'backward' ? start : end

  const centerLine = multiline ? pixels(style.lineHeight) / 2 : 0
  if (!value && style.textIndent === '0px') return {advance: 0, line: centerLine}

  const doc = input.ownerDocument
  const mirror = doc.createElement('span')
  mirror.setAttribute('aria-hidden', 'true')
  mirror.lang = input.closest('[lang]')?.getAttribute('lang') ?? doc.documentElement.lang
  mirror.style.cssText = `
    all: initial;
    position: fixed;
    top: 0;
    left: 0;
    display: block;
    width: ${width}px;
    visibility: hidden;
    pointer-events: none;
    overflow: hidden;
    direction: ${style.direction};
    unicode-bidi: isolate;
    text-align: start;
    white-space: ${multiline ? 'pre-wrap' : 'pre'};
    overflow-wrap: ${style.overflowWrap};
    word-break: ${style.wordBreak};
  `
  for (const property of typography) {
    mirror.style.setProperty(property, style.getPropertyValue(property))
  }

  // Measure the complete run so shaping and kerning survive mid-string edits.
  const text = doc.createTextNode(multiline && value.endsWith('\n') ? value+'\u200b' : value)
  mirror.attachShadow({mode: 'closed'}).appendChild(text)

  try {
    doc.body.appendChild(mirror)
    const range = doc.createRange()
    range.setStart(text, offset)
    range.collapse(true)

    const box = mirror.getBoundingClientRect()
    const caret = range.getClientRects()[0]
    if (caret && box.width > 0) {
      // Remove any scale inherited from the document before applying the input's scale.
      const rtl = style.direction === 'rtl'
      const edge = visualEdge(text, offset, caret, rtl, box)
      const position = rtl ? box.right - edge : edge - box.left
      return {
        advance: position * width / box.width,
        line: (caret.top + caret.height / 2 - box.top) * width / box.width
      }
    }

    // Some engines omit rectangles for collapsed ranges.
    text.data = value.slice(0, offset)
    mirror.style.width = 'max-content'
    return {advance: pixels(getComputedStyle(mirror).width), line: centerLine}
  } finally {
    text.data = ''
    mirror.remove()
  }
}

export function caretPosition(input: TextField, stage: HTMLElement): {x: number; y: number} {
  const field = input.getBoundingClientRect()
  const bounds = stage.getBoundingClientRect()
  if (!bounds.width || !bounds.height || !field.width || !field.height) {
    return {x: 0.5, y: 0.5}
  }

  const style = getComputedStyle(input)
  const borderLeft = pixels(style.borderLeftWidth)
  const borderRight = pixels(style.borderRightWidth)
  const borderTop = pixels(style.borderTopWidth)
  const borderBottom = pixels(style.borderBottomWidth)
  const left = borderLeft + pixels(style.paddingLeft)
  const right = borderRight + pixels(style.paddingRight)
  const top = borderTop + pixels(style.paddingTop)
  const bottom = borderBottom + pixels(style.paddingBottom)

  // Resolved CSS dimensions preserve fractional layout pixels that client sizes round.
  const borderBox = style.boxSizing === 'border-box'
  const layoutWidth = style.width.endsWith('px')
    ? pixels(style.width) + (borderBox ? 0 : left + right)
    : input.clientWidth + borderLeft + borderRight
  const layoutHeight = style.height.endsWith('px')
    ? pixels(style.height) + (borderBox ? 0 : top + bottom)
    : input.clientHeight + borderTop + borderBottom

  const scaleX = field.width / (layoutWidth || field.width)
  const scaleY = field.height / (layoutHeight || field.height)
  const contentWidth = Math.max(1, layoutWidth - left - right)
  const {advance, line} = measureCaret(input, style, contentWidth)
  const start=style.direction==='rtl'?layoutWidth-right-advance:left+advance
  const visibleX = Math.max(left, Math.min(layoutWidth - right, start - input.scrollLeft))
  const caretX = field.left + visibleX * scaleX
  const center = input instanceof HTMLTextAreaElement
    ? line - input.scrollTop
    : (layoutHeight - top - bottom) / 2
  const caretY = field.top + (top + center) * scaleY

  return {
    x: (caretX - bounds.left) / bounds.width,
    y: (caretY - bounds.top) / bounds.height
  }
}
