import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clockMinutes,
  clockText,
  fromParts,
  labelDay,
  labelMonth,
  monthDays,
  monthStart,
  parts,
  shiftMonth,
  today,
  weekStart,
} from '../src/calendar/dates.ts'

const utcDay = (year, month, day) => Date.UTC(year, month - 1, day) / 86_400_000

test('Persian dates round-trip through UTC epoch days on both sides of Nowruz', () => {
  for (const [epoch, year, month, day] of [
    [-1, 1348, 10, 10],
    [0, 1348, 10, 11],
    [utcDay(2021, 3, 20), 1399, 12, 30],
    [utcDay(2021, 3, 21), 1400, 1, 1],
    [utcDay(2024, 3, 19), 1402, 12, 29],
    [utcDay(2024, 3, 20), 1403, 1, 1],
    [utcDay(2025, 3, 20), 1403, 12, 30],
    [utcDay(2025, 3, 21), 1404, 1, 1],
    [utcDay(2131, 3, 21), 1510, 1, 1],
  ]) {
    assert.deepEqual(parts(epoch), { year, month, day })
    assert.equal(fromParts(year, month, day, 'persian'), epoch)
  }
})

test('invalid input and dates that would roll into the next month are rejected', () => {
  for (const [year, month, day] of [
    [1402, 12, 30], [1403, 12, 31], [1404, 7, 31], [1404, 12, 30],
    [1404, 0, 1], [1404, 13, 1], [1404, 1, 0], [1404, 1, 32],
    [1404.5, 1, 1], [1404, 1.5, 1], [1404, 1, 1.5], [NaN, 1, 1],
    [1404, Infinity, 1], [1404, 1, NaN], [1_000_000, 1, 1],
  ]) {
    assert.equal(fromParts(year, month, day), undefined)
  }
  assert.equal(fromParts(1900, 2, 29, 'gregory'), undefined)
  assert.equal(fromParts(2025, 4, 31, 'gregory'), undefined)
})

test('Gregorian dates use the same epoch and support leap centuries', () => {
  assert.equal(fromParts(1970, 1, 1, 'gregory'), 0)
  assert.equal(fromParts(2000, 2, 29, 'gregory'), utcDay(2000, 2, 29))
  assert.deepEqual(parts(fromParts(1403, 12, 30), 'gregory'), { year: 2025, month: 3, day: 20 })
  assert.equal(monthStart(utcDay(2024, 2, 29), 'gregory'), utcDay(2024, 2, 1))
})

test('Tehran date and clock roll over at the same millisecond, including historical DST', () => {
  const midnight = Date.UTC(2025, 2, 20, 20, 30)
  assert.equal(today(midnight - 1), utcDay(2025, 3, 20))
  assert.equal(clockMinutes(midnight - 1), 1439)
  assert.equal(today(midnight), utcDay(2025, 3, 21))
  assert.equal(clockMinutes(midnight), 0)
  assert.equal(today(Date.UTC(2021, 6, 1, 19, 30)), utcDay(2021, 7, 2))
  assert.equal(clockMinutes(Date.UTC(2021, 6, 1, 19, 30)), 0)
  assert.equal(clockMinutes(Date.UTC(2025, 6, 1, 19, 30)), 1380)
})

test('weeks begin on Saturday, including weeks before the epoch', () => {
  assert.equal(weekStart(-6), -12)
  assert.equal(weekStart(0), -5)
  assert.equal(weekStart(1), -5)
  assert.equal(weekStart(2), 2)
  assert.equal(weekStart(utcDay(2025, 3, 21)), utcDay(2025, 3, 15))
})

test('month grids cover exactly the Saturday-to-Friday weeks containing that month', () => {
  for (const [date, system, firstSaturday, length] of [
    [utcDay(2025, 2, 9), 'gregory', utcDay(2025, 2, 1), 28],
    [utcDay(2025, 3, 20), 'persian', utcDay(2025, 2, 15), 35],
    [utcDay(2025, 3, 21), 'persian', utcDay(2025, 3, 15), 42],
    [utcDay(2026, 3, 21), undefined, utcDay(2026, 3, 21), 35],
  ]) {
    assert.deepEqual(monthDays(date, system), Array.from({ length }, (_, i) => firstSaturday + i))
  }
  assert.equal(monthStart(utcDay(2025, 3, 20)), utcDay(2025, 2, 19))
})

test('monthly recurrences clamp against each target month using the original day', () => {
  const start = fromParts(1403, 6, 31)
  assert.equal(shiftMonth(start, 0), start)
  assert.equal(shiftMonth(start, 1), fromParts(1403, 7, 30))
  assert.equal(shiftMonth(start, 6), fromParts(1403, 12, 30))
  assert.equal(shiftMonth(start, 7), fromParts(1404, 1, 31))
  assert.equal(shiftMonth(start, 18), fromParts(1404, 12, 29))
  assert.equal(shiftMonth(start, -13), fromParts(1402, 5, 31))
  assert.equal(shiftMonth(utcDay(2024, 1, 31), 1, 'gregory'), utcDay(2024, 2, 29))
  assert.equal(shiftMonth(utcDay(2025, 3, 31), -1, 'gregory'), utcDay(2025, 2, 28))
})

test('labels and zero-padded 24-hour times use Persian text and digits', () => {
  const nowruz = utcDay(2025, 3, 21)
  assert.equal(labelDay(nowruz), 'جمعه ۱ فروردین')
  assert.equal(labelMonth(nowruz), 'فروردین ۱۴۰۴')
  assert.equal(labelDay(nowruz, 'gregory'), 'جمعه ۲۱ مارس')
  assert.equal(labelMonth(nowruz, 'gregory'), 'مارس ۲۰۲۵')
  assert.equal(clockText(0), '۰۰:۰۰')
  assert.equal(clockText(9 * 60 + 5), '۰۹:۰۵')
  assert.equal(clockText(1439), '۲۳:۵۹')
})
