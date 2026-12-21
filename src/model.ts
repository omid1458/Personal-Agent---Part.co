export type Method = 'mobile' | 'work'
export type PreviewStep = 'start' | 'code' | 'choose'
export type View = PreviewStep | Method | 'done'
const peek = {id:'peek', title:'کنجکاوها', version:13, dark:false, agent:0} as const
const sorbet = {id:'sorbet', title:'پشمالو', version:16, dark:false, agent:0} as const
const current = {id:'current', title:'موج آبی', version:17, dark:false, agent:1} as const
const pals = {id:'pals', title:'جمع آوا', version:21, dark:false, agent:2} as const

export const editions = [
  {id:'immersion', title:'نوا', version:12, dark:true, agent:1},
  peek,
  {id:'prism', title:'نگاه', version:14, dark:false, agent:3},
  {id:'sound', title:'آواگراف',version:15, dark:true, agent:1},
  sorbet,
  current,
  {id:'stars', title:'شب‌تاب',version:18, dark:true, agent:3},
  {id:'badge', title:'کارت من',version:19, dark:false, agent:2},
  {id:'fire', title:'اخگر',version:20, dark:true, agent:0},
  pals
] as const
export type Edition=typeof editions[number]

// Presentation order is independent of the archived ten-screen collection.
export const lineup = [sorbet, pals, current, peek] as const
export type Featured = typeof lineup[number]
export const steps = [
  {id:'start', label:'ورود'},
  {id:'code', label:'تأیید کد'},
  {id:'choose', label:'انتخاب دستیار'}
] as const

export function persian(value:number|string){
  return String(value).replace(/[0-9]/g,n=>'۰۱۲۳۴۵۶۷۸۹'[Number(n)])
}

export function latinDigits(value:string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15))
}
export function normalizePhone(value:string) {
  return latinDigits(value).replace(/[\s\u200e\u200f\-()]/g, '').replace(/^(?:\+98|0098|98|0)(?=9)/,'')
}
export function validEmail(value:string) {
  const email = value.trim()
  return /^[^@\s.,<>:;\"()[\]\\]+(?:\.[^@\s.,<>:;\"()[\]\\]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(email)
}
export function inputIssue(method:Method, value:string){
  if (method==='mobile') {
    if (!value.trim()) return 'شمارهٔ موبایل را وارد کنید.'
    if (!/^9\d{9}$/.test(normalizePhone(value))) return 'شماره را مثل ۹۱۲ ۳۴۵ ۶۷۸۹ وارد کنید.'
  }
  if (method==='work') {
    if (!value.trim()) return 'ایمیل کاری را وارد کنید.'
    if (!validEmail(value)) return 'ایمیل را به شکل name@company.com وارد کنید.'
  }
  return ''
}
export const demoCode='123456'
