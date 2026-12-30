export type CalendarSystem = 'persian' | 'gregory'
type DateParts = { year: number; month: number; day: number }

const dayMs = 86_400_000
const tehran = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric',
  hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
})
const persian = new Intl.DateTimeFormat('en-US', {
  calendar: 'persian', timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
})
const clock = new Intl.DateTimeFormat('fa-IR', {
  timeZone: 'UTC', hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
})

function labelFormatter(calendar: CalendarSystem) {
  return new Intl.DateTimeFormat('fa-IR', {
    calendar, timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

const labels = { persian: labelFormatter('persian'), gregory: labelFormatter('gregory') }

function fields(formatter: Intl.DateTimeFormat, ms: number) {
  return Object.fromEntries(formatter.formatToParts(ms).map(({ type, value }) => [type, value] as const))
}

// setUTCFullYear preserves years 1–99, which Date.UTC would map to 1901–1999.
function gregorianDay(year: number, month: number, day: number): number {
  return new Date(0).setUTCFullYear(year, month - 1, day) / dayMs
}

export function today(now = Date.now()): number {
  const { year, month, day } = fields(tehran, now)
  return gregorianDay(Number(year), Number(month), Number(day))
}

export function clockMinutes(now = Date.now()): number {
  const { hour, minute } = fields(tehran, now)
  return Number(hour) * 60 + Number(minute)
}

export function parts(day: number, system: CalendarSystem = 'persian'): DateParts {
  if (system === 'gregory') {
    const date = new Date(day * dayMs)
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
  }
  const date = fields(persian, day * dayMs)
  return { year: Number(date.year), month: Number(date.month), day: Number(date.day) }
}

function persianMonthOffset(month: number): number {
  return 30 * (month - 1) + Math.min(month - 1, 6)
}

function firstDay(year: number, month: number, system: CalendarSystem): number {
  if (system === 'gregory') return gregorianDay(year, month, 1)

  // July falls safely inside the Persian year. Let Intl determine Nowruz and leap years.
  const july = gregorianDay(year + 621, 7, 1)
  if (!Number.isFinite(july)) return NaN
  const anchor = parts(july)
  const nowruz = july - (anchor.day - 1) - persianMonthOffset(anchor.month)
  return nowruz + persianMonthOffset(month)
}

export function fromParts(
  year: number, month: number, day: number, system: CalendarSystem = 'persian',
): number | undefined {
  if (![year, month, day].every(Number.isInteger)) return undefined
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return undefined

  const result = firstDay(year, month, system) + day - 1
  if (!Number.isFinite(new Date(result * dayMs).getTime())) return undefined
  const actual = parts(result, system)
  return actual.year === year && actual.month === month && actual.day === day ? result : undefined
}

export function weekStart(day: number): number {
  // The first Saturday after the epoch was day 2.
  return 2 + 7 * Math.floor((day - 2) / 7)
}

export function monthStart(day: number, system: CalendarSystem = 'persian'): number {
  return day - parts(day, system).day + 1
}

function lastDay(first: number, system: CalendarSystem): number {
  // 31 days after the first always lands in the following month.
  return monthStart(first + 31, system) - 1
}

export function shiftMonth(day: number, delta: number, system: CalendarSystem = 'persian'): number {
  const date = parts(day, system)
  const index = date.month - 1 + delta
  const years = Math.floor(index / 12)
  const first = firstDay(date.year + years, index - 12 * years + 1, system)
  return Math.min(first + date.day - 1, lastDay(first, system))
}

export function monthDays(day: number, system: CalendarSystem = 'persian'): number[] {
  const first = monthStart(day, system)
  const start = weekStart(first)
  const end = weekStart(lastDay(first, system)) + 7
  return Array.from({ length: end - start }, (_, i) => start + i)
}

export function labelDay(day: number, system: CalendarSystem = 'persian'): string {
  const date = fields(labels[system], day * dayMs)
  return `${date.weekday} ${date.day} ${date.month}`
}

export function labelMonth(day: number, system: CalendarSystem = 'persian'): string {
  const date = fields(labels[system], day * dayMs)
  return `${date.month} ${date.year}`
}

export function clockText(minutes: number): string {
  if (minutes === 1440) return '۲۴:۰۰'
  return clock.format(minutes * 60_000)
}
