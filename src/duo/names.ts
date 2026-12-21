const graphemes = new Intl.Segmenter('fa', { granularity: 'grapheme' })
const maxLength = 24

const arabicLetter = String.raw`(?=\p{Script=Arabic})\p{L}`
const halfSpace = String.raw`(?<=${arabicLetter}\p{M}*)\u200C(?=${arabicLetter})`
const emojiJoiner = String.raw`(?<=\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?)\u200D(?=\p{Extended_Pictographic})`
const emojiSelector = String.raw`(?<=\p{Emoji})[\uFE0E\uFE0F]`
const flagTags = String.raw`(?<=\u{1F3F4})[\u{E0020}-\u{E007E}]+\u{E007F}`
const invisible = String.raw`[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}]`

// Capture legitimate formatting so replacement removes only stray controls.
const formatting = new RegExp(
  `(${halfSpace}|${emojiJoiner}|${emojiSelector}|${flagTags})|${invisible}`,
  'gu',
)

export function displayName(value: string): string {
  return value
    .normalize('NFC')
    .replace(/\p{White_Space}+/gu, ' ')
    .replace(/\u200C{2,}/gu, '\u200C')
    .replace(formatting, '$1')
    .replace(/(^| )\p{M}+/gu, '$1')
    .replace(/ +/g, ' ')
    .trim()
    .normalize('NFC')
}

export function nameIssue(value: string): string {
  const name = displayName(value)
  if (!name) return 'نام دلخواهتان را وارد کنید.'
  if (!/\p{L}/u.test(name)) return 'نام باید حداقل یک حرف داشته باشد.'

  let count = 0
  for (const _ of graphemes.segment(name)) {
    count += 1
    if (count > maxLength) return 'نام حداکثر ۲۴ نویسه باشد.'
  }

  return ''
}
