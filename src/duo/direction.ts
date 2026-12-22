// The keyboard language isn't exposed consistently. Anchor mixed content to
// the first letter so punctuation, numbers and emoji never move an empty field.
export function textDirection(value:string):'rtl'|'ltr'{
  const first=value.match(/\p{L}/u)?.[0]
  return first&&/\p{Script=Latin}/u.test(first)?'ltr':'rtl'
}
