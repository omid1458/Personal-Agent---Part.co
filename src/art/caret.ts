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

function measureAdvance(input: HTMLInputElement, style: CSSStyleDeclaration, width: number): number {
  const value = input.value
  const start = input.selectionStart ?? value.length
  const end = input.selectionEnd ?? start
  const offset = input.selectionDirection === 'backward' ? start : end

  if (offset === 0 && style.textIndent === '0px') return 0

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
    white-space: pre;
  `
  for (const property of typography) {
    mirror.style.setProperty(property, style.getPropertyValue(property))
  }

  // Measure the complete run so shaping and kerning survive mid-string edits.
  const text = doc.createTextNode(value || '\u200b')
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
      const position=style.direction==='rtl'?box.right-caret.right:caret.left-box.left
      return position * width / box.width
    }

    // Some engines omit rectangles for collapsed ranges.
    text.data = value.slice(0, offset)
    mirror.style.width = 'max-content'
    return pixels(getComputedStyle(mirror).width)
  } finally {
    text.data = ''
    mirror.remove()
  }
}

export function caretPosition(input: HTMLInputElement, stage: HTMLElement): {x: number; y: number} {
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
  const advance = measureAdvance(input, style, contentWidth)
  const start=style.direction==='rtl'?layoutWidth-right-advance:left+advance
  const caretX = field.left + (start - input.scrollLeft) * scaleX
  const caretY = field.top + (top + (layoutHeight - top - bottom) / 2) * scaleY

  return {
    x: (caretX - bounds.left) / bounds.width,
    y: (caretY - bounds.top) / bounds.height
  }
}
