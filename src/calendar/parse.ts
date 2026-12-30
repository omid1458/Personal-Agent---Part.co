import { latinDigits } from '../model.ts'
import { fromParts, parts, shiftMonth, weekStart } from './dates.ts'

export type ParsedPlan = {
  title: string
  date: number
  endDate?: number
  kind: 'task' | 'event'
  start?: number
  end?: number
  reminder?: number
  location?: string
  repeat: 'once' | 'daily' | 'weekly' | 'monthly'
  priority: 'high' | 'normal' | 'low'
  problem?: string
}

type Take = (source: string) => RegExpExecArray | null

const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سهشنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
const months = 'فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' ')
const names = 'صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده سیزده چهارده پانزده شانزده هفده هجده نوزده'.split(' ')
for (const ten of ['بیست', 'سی', 'چهل', 'پنجاه']) {
  names.push(ten, ...names.slice(1, 10).map(unit => ten + ' و ' + unit))
}
const numeral = '(?:\\d+|' + names.slice().reverse().join('|') + ')'

function value(input: string) {
  const name = input.replace(/\s+/g, ' ')
  return /^\d+$/.test(name) ? Number(name) : names.indexOf(name)
}

// Persian words need Unicode-aware boundaries, including half-spaces.
function phrase(source: string) {
  return new RegExp('(?<!\\S)(?:' + source.replaceAll(' ', '\\s+') + ')(?!\\S)', 'u')
}

const datePrefix = '(?:برای )?(?:در )?(?:روز |به تاریخ |تاریخ )?'
const dayName = '(?:(?:یک|دو|سه|چهار|پنج)\\s*شنبه|شنبه|جمعه)'
const relative = '(?:پس\\s*فردا|فردا|امروز|امشب)'
const invalidDate = 'تاریخ را بررسی و اصلاح کنید.'

function readDate(take: Take, plan: ParsedPlan, fallback: number) {
  const base = plan.date
  let found = false

  function select(day: number | undefined) {
    if (day === undefined || !Number.isSafeInteger(day) || Math.abs(day) >= 1_000_000 || (found && plan.date !== day)) {
      plan.problem = invalidDate
    } else {
      plan.date = day
    }
    found = true
  }

  const span = take('(?:از )?(' + relative + ') تا (' + relative + ')')
    ?? take('(?:از )?(\\d{1,2}) تا (\\d{1,2}) (' + months.join('|') + ')(?: (\\d{4}))?')
  if (span) {
    const [, start, end, month, year] = span
    const suffix=month?' '+month+(year?' '+year:''):''
    const first=queryRange(start+suffix,base)?.first
    const last=queryRange(end+suffix,base)?.first
    select(first)
    if(first===undefined||last===undefined||last<=first)plan.problem=invalidDate
    else plan.endDate=last
  }
  if (take('هر ' + numeral + ' (?:روز|ماه|هفته)|هر سال')) {
    plan.problem = 'دورهٔ تکرار را انتخاب کنید.'
  }
  const cadence = take('هر (روز|هفته|ماه)')
    ?? take('(?:^\\s*|به صورت |(?<=(?:کار|تسک|وظیفه) ))(روزانه|هفتگی|ماهانه)')
  if (cadence) {
    const unit = cadence[1]
    plan.repeat = unit.startsWith('روز') ? 'daily' : unit.startsWith('هفت') ? 'weekly' : 'monthly'
  }

  const numeric = take(datePrefix + '(\\d+)[/-](\\d+)[/-](\\d+)')
  const ordinal = '(اول|(?:بیست و )?سوم|' + numeral + ')(?:\\s*ام|م)?'
  const named = take(datePrefix + ordinal + ' (' + months.join('|') + ')(?:\\s*ماه)?(?: (?:سال )?(\\d+))?')
  if (numeric) {
    const [, first, month, last] = numeric
    const [year, day] = first.length === 4 ? [first, last] : [last, first]
    const system = +year >= 1700 ? 'gregory' : 'persian'
    select(year.length === 4 ? fromParts(+year, +month, +day, system) : undefined)
  }

  const monthDay = named ?? (plan.repeat === 'monthly' ? take('روز ' + ordinal) : null)
  if (monthDay) {
    const day = value(monthDay[1].replace('اول', 'یک').replace('سوم', 'سه'))
    const today = parts(base)
    if (named) {
      const month = months.indexOf(named[2]) + 1
      const passed = month < today.month || (month === today.month && day < today.day)
      const year = named[3] ? Number(named[3]) : today.year + Number(passed)
      select(named[3] && named[3].length !== 4 ? undefined : fromParts(year, month, day))
    } else {
      const target = day < today.day ? parts(shiftMonth(base, 1)) : today
      select(fromParts(target.year, target.month, day))
    }
  }

  const near = take(datePrefix + '(' + relative + ')')
  if (near) select(base + (near[1].startsWith('پس') ? 2 : near[1] === 'فردا' ? 1 : 0))

  const offset = take(datePrefix + '(?:(' + numeral + ') )?(روز|هفته|ماه) (?:دیگر|دیگه|بعد|آینده)')
  const weekday = take(datePrefix + '(هر |روزهای )?(' + dayName + ')(\\s*ها)?(?: (?:ی )?(بعد(?! از)|آینده))?')
  if (offset) {
    const count = offset[1] ? value(offset[1]) : 1
    if (count > 1_000_000 || (offset[2] === 'ماه' && count > 32768)) select(undefined)
    else if (offset[2] === 'ماه') select(shiftMonth(base, count))
    else if (!weekday || offset[2] !== 'هفته') select(base + count * (offset[2] === 'هفته' ? 7 : 1))
  }
  if (weekday) {
    if (weekday[1] || weekday[3]) plan.repeat = 'weekly'
    const index = weekdays.indexOf(weekday[2].replace(/\s/g, ''))
    const day = weekStart(base) + index
    if (offset?.[2] === 'هفته') select(day + 7 * (offset[1] ? value(offset[1]) : 1))
    else if (found) {
      if (weekStart(plan.date) + index !== plan.date) plan.problem = invalidDate
    } else select(day + (day < base || (day === base && weekday[4]) ? 7 : 0))
  }
  const extraDate = relative + '|' + dayName + '|\\d+[/]\\S*|\\d+ (' + months.join('|') + ')'
  if (take(extraDate) || take('دیروز|پریروز|هفته گذشته|ماه گذشته')) plan.problem = invalidDate
  if (!found) plan.date = fallback
  return near?.[1] === 'امشب'
}

export function queryRange(query: string, today: number) {
  let text = query
  const date: ParsedPlan = {title:'', kind:'task', date:today, repeat:'once', priority:'normal'}
  readDate(source => {
    const match = phrase(source).exec(text)
    if (match) text = text.replace(match[0], ' ')
    return match
  }, date, today)
  if (!date.problem) return {first:date.date, end:(date.endDate??date.date)+1}
}

export function querySpan(query: string) {
  // In «روز ۱۵ دی ماه», both روز and ماه belong to the named date.
  if (phrase('(?:' + months.join('|') + ')(?:\\s*ماه)?').test(query)) return
  const match=phrase('(?:(' + numeral + ') )?(ماه|هفته|روز)(?: (بعد|آینده|دیگه|دیگر|پیش|گذشته|قبل))?').exec(query)
  if (!match) return
  const [,amount,unit,period]=match
  if (unit==='روز'&&!period&&!amount) return
  const count=amount?value(amount):1
  const rolling=!!amount && (period==='آینده' || query.includes('تا '))
  const past=!!period && /پیش|گذشته|قبل/.test(period)
  return {unit,rolling,count,offset:period?(past?-count:count):0}
}

const period = 'صبح|بامداد|قبل\\s*از\\s*ظهر|ظهر|بعد\\s*از\\s*ظهر|عصر|شب'
const clock = '(' + numeral + ')(?:\\s*:\\s*(\\d+)| و (نیم|ربع|' + numeral + ')(?: دقیقه)?)?(?: (' + period + '))?'

function minutes(hour: string, digits = '', spoken = '', marker = '') {
  let h = value(hour)
  let m = Number(digits)
  if (spoken === 'نیم') m = 30
  else if (spoken === 'ربع') m = 15
  else if (spoken) m = value(spoken)
  if (h < 0 || h > 23 || m < 0 || m > 59 || (digits && digits.length !== 2)) return
  if (marker) {
    if (h < 1 || h > 12) return
    const pm = /^(بعد|ظهر|عصر|شب)/.test(marker) && !(h === 12 && marker === 'شب')
    h = h % 12 + (pm ? 12 : 0)
  }
  return h * 60 + m
}

function readTime(take: Take, plan: ParsedPlan, tonight: boolean) {
  if (take('(?:نیم|' + numeral + ') (?:دقیقه|ساعت) (?:دیگه|دیگر|بعد)')) {
    plan.problem = 'زمان دقیق را وارد کنید.'
  }
  const before = take('(' + period + ')(?= (?:از )?ساعت )')
  const prefix = '(?:(?:برای|در) )?(?:از )?'
  const range = take(prefix + '(?:ساعت )?' + clock + '(?: تا |\\s*[-–]\\s*)(?:ساعت )?' + clock)
  const single = '(?:ساعت |(?=\\d+\\s*:)|(?=' + numeral + ' (?:' + period + ')))'
  const time = range ?? take(prefix + single + clock)
  if (time) {
    const [, h, m, spoken, ampm, endH, endM, endSpoken, endPeriod] = time
    const marker = ampm || before?.[1] || (tonight && value(h) <= 12 ? 'شب' : '')
    const crossesNoon = /^(ظهر|بعد)/.test(endPeriod) && value(h) >= 9 && value(h) < 12
    const start = minutes(h, m, spoken, marker || (crossesNoon ? 'صبح' : endPeriod))
    if (start === undefined) plan.problem = 'ساعت شروع را اصلاح کنید.'
    else {
      plan.start = start
      if (range) {
        const end = minutes(endH, endM, endSpoken, endPeriod || marker)
        if (end === undefined || (plan.endDate===undefined && end <= start)) plan.problem = 'ساعت پایان باید معتبر و بعد از شروع باشد.'
        else plan.end = end
      }
    }
  }
  if (take('ساعت|\\d+:\\S*|تا(?=\\s*$)') || (time && take('تا'))) {
    plan.problem = 'ساعت شروع و پایان را بررسی کنید.'
  }
}

export function parsePlan(raw: string, base: number, freeform = false, fallback = base): ParsedPlan | undefined {
  let text = latinDigits(raw)
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/(?<!\d):(?!\d)/g, ' ')
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u200c-\u200f،,؛.!«»"()]/g, ' ')
  const has = (source: string) => phrase(source).test(text)
  if (!text.trim() || /[؟?]/.test(raw)) return
  if (has('کی|کیه|کجاست|چه|چند|چنده|چطور|چیه|کدام|آیا|نشون بده|نشان بده|نمایش بده|بگو|پیدا کن|بخون')) return
  if (has('کنسل کن|ویرایش کن|باز کن|عقب بنداز|جلو بنداز|تکمیل کن|انجام شده|پاکش کن|تغییرش بده')) return
  if (has('یادداشت|یاد\\s*داشت کن|لغو کن|حذف کن|پاک کن|تغییر بده|جا\\s*به\\s*جا کن|منتقل کن|انجام شد|نکن|ننداز|نذار|نساز')) return

  // Keep matched spans aligned with the original spelling, digits and half-spaces.
  let title = raw
  function take(source: string) {
    const match = phrase(source).exec(text)
    if (match) {
      const cut = (s: string) => s.slice(0, match.index) + ' ' + s.slice(match.index + match[0].length)
      title = cut(title)
      text = cut(text)
    }
    return match
  }

  const reminder = take('(?:(?:به من|بهم|برام) )?(?:یادم (?:بنداز|بینداز|بیار)|یاد\\s*آوری کن)(?: که)?')
  const action = take('تنظیم کن|هماهنگ کن|ست کن|ثبت کن|اضافه کن|ایجاد کن|تعریف کن|برنامه\\s*ریزی کن|بساز|بذار|بزار|بگذار')
  if (!reminder && !action) {
    if (!freeform || has('(?:بگیر|بده|بفرست|کن|بزن|بیار)\\s*$')) return
    if (has('دارم|داریم|موعد|جلسه بعدی|قرار بعدی|برنامه (?:امروز|فردا)(?: من)?')) return
  }
  const calendar = take('(?:(?:در|تو|توی|داخل|به) )?تقویمم?')
  const event = has('جلسه|میتینگ|ملاقات|قرار|رویداد|کلاس|نشست|مصاحبه|همایش|وقت|نوبت|سفر')
  if (!reminder && action && !calendar && !event && !has('کار|تسک|وظیفه|یادآور|یادآوری')) {
    if (!/ثبت|اضافه|بذار|بگذار|بزار/.test(action[0]) || !has(relative + '|' + dayName + '|ساعت|هر|\\d+[/:-]\\S*|' + months.join('|'))) return
  }

  take('^\\s*(?:آوا |سلام )?(?:لطفا|برام|برای من|می\\s*خوام)')
  const plan: ParsedPlan = {
    title: '', date: base, kind: event ? 'event' : 'task', repeat: 'once', priority: 'normal',
  }
  const notice = take('(?:و )?(نیم|' + numeral + ') (دقیقه|ساعت|روز) (?:قبل|زودتر)(?: از (?:شروع|جلسه))?')
  if (notice) {
    const count = notice[1] === 'نیم' ? 0.5 : value(notice[1])
    const lead = count * (notice[2] === 'ساعت' ? 60 : notice[2] === 'روز' ? 1440 : 1)
    if (Number.isInteger(lead) && lead > 0 && lead <= 1440) plan.reminder=lead
    else plan.problem = 'زمان یادآوری را بررسی کن.'
  }
  const tonight = readDate(take, plan, fallback)
  readTime(take, plan, tonight)
  const priority = take('(?:با )?اولویت (بالا|زیاد|پایین|کم|عادی|معمولی|متوسط|فوری|مهم)|خیلی مهم|کم\\s*اهمیت|مهم|فوری')
  if (priority) {
    if (/کم|پایین/.test(priority[0])) plan.priority = 'low'
    else if (!/معمولی|عادی|متوسط/.test(priority[0])) plan.priority = 'high'
  }
  const type = take('^\\s*(?:(?:یه|یک) )?(تسک|وظیفه|کار|رویداد|یادآور|یادآوری)(?: جدید)?')
  if (type) plan.kind = type[1] === 'رویداد' ? 'event' : 'task'
  else if (plan.end !== undefined && !reminder) plan.kind = 'event'
  if (plan.endDate!==undefined) {
    plan.kind='event'
    if (plan.repeat!=='once') {
      plan.repeat='once'
      plan.problem='بازهٔ چندروزه و تکرار را بررسی کن.'
    }
    take('(?:یک|یه) رویداد')
  }
  take('(?:(?:را|رو) )?(?:را|رو|برام|لطفا)\\s*$')
  if (plan.kind === 'event') {
    const location=take('(?:در|توی|داخل|محل) (?:شهر )?([\\p{L}\\d]+(?: [\\p{L}\\d]+){0,4}?)(?= (?:(?:یه|یک) )?(?:جلسه|میتینگ|ملاقات|همایش|قرار|کلاس) |\\s*$)')
    if (location) plan.location=location[1].replace(/\s+/g,' ')
  }
  take('^\\s*(?:یک|یه)(?= (?:جلسه|میتینگ|قرار|ملاقات|کلاس|وقت|نشست|مصاحبه))')
  take('^\\s*(?:با عنوان|به نام|با موضوع|برای|که)')
  plan.title = title.replace(/^[\s،,؛.!:«»"()]+|[\s،,؛.!:«»"()]+$/g, '').replace(/\s+/g, ' ')
  if (!plan.title) plan.problem ??= 'عنوان را وارد کنید.'
  return plan
}
