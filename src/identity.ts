import {normalizePhone} from './model.ts'

export function maskedIdentity(method:'mobile'|'work',value:string):string {
  const clean = value.replace(/\p{Bidi_Control}/gu, '').trim()

  if (method === 'mobile') {
    const phone = normalizePhone(clean)
    if (!/^\d+$/.test(phone) || phone.length <= 4) return '+98 •••'

    const suffix = phone.slice(-4)
    if (phone.length < 10) return `+98 ••• ${suffix}`
    return `+98 ${phone.slice(0, 3)} ••• ${suffix}`
  }

  const at = clean.lastIndexOf('@')
  if (at < 1 || at === clean.length - 1) return '•••'

  const local = Array.from(clean.slice(0, at))
  const visible = local.slice(0, Math.min(2, local.length - 1)).join('')
  return `${visible}•••${clean.slice(at)}`
}
