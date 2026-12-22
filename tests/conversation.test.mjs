import test from 'node:test'
import assert from 'node:assert/strict'
import {respond, prompts, normalize, matches} from '../src/conversation/assistant.ts'

const sessionDate = Date.parse('2026-03-03T12:00:00Z')
const ask = (q,previous=[]) => respond(q,previous,sessionDate)

test('the first chat example makes a local meeting draft with the requested person and time',()=>{
  const sample='برای امروز ساعت ۱۰ یک جلسه با خانم حبیبی خیا تنظیم کن.'
  const reply=ask(sample,[ask(prompts.meetings)])
  assert.equal(reply.kind,'appointment')
  assert.equal(prompts.appointment,sample)
  assert.match(reply.source,/نمونه/)
  assert.match(reply.rows[0].title,/خانم حبیبی خیا/)
  assert.match(reply.rows[0].detail,/امروز، ساعت ۱۰:۰۰/)
  assert.doesNotMatch(JSON.stringify(reply),/مشهد/)
  const edited=ask('برای امروز ساعت 14:30 یک جلسه با سارا تنظیم کن')
  assert.match(edited.rows[0].title,/سارا/)
  assert.match(edited.rows[0].detail,/۱۴:۳۰/)
  assert.equal(ask(sample.replace('۱۰','۲۵')).kind,'help')
  assert.equal(ask('یادداشت کن '+sample).kind,'note')
  assert.equal(ask('جلسه با خانم حبیبی خیا را لغو کن').kind,'help')
  assert.equal(ask('جلسه‌های مشهد را لیست کن').kind,'meetings')
})

test('Mashhad sample crosses the Persian year and returns three chronologically sorted appointments',()=>{
  const result=ask(prompts.meetings)
  assert.equal(result.kind,'meetings')
  assert.equal(result.rows.length,3)
  assert.match(result.rows[0].detail,/۱۴۰۴/)
  assert.match(result.rows[2].detail,/۱۴۰۵/)
  assert.match(result.source,/نمونه/)
  assert.match(result.text,/مشهد/)
})

test('Filtered timeline, date, follow-up details and preparation remain scoped to this chat',()=>{
  const all=ask(prompts.meetings)
  const week=ask('فقط هفته اول',[all])
  assert.equal(week.rows.length,1)
  const first=ask('اولی با کیه؟',[all,week])
  assert.match(first.text,/مدیران شعب/)
  assert.match(ask('قدم بعدی چیه؟',[all,week,first]).text,/فروش/)
  assert.equal(ask('اولی با کیه؟').kind,'help')
  assert.equal(ask('دومی چی؟',[all,week]).kind,'help')
  assert.match(ask('دومی با کیه؟',[all]).text,/محصول/)
  assert.match(ask('جلسه ۲ فروردین با کیه؟',[all]).text,/محصول/)
})

test('Actual management examples are explicit local sample records',()=>{
  assert.match(ask('آیا طراحی لندینگ پیج تمام شده؟').text,/بررسی/)
  assert.match(ask('گزارش امروز').rows[0].title,/محصول/)
  const note=ask('یادداشت کن گزارش محصول را بخوانم')
  assert.equal(note.kind,'note')
  assert.equal(note.rows[0].title,'گزارش محصول را بخوانم')
  assert.equal(ask('یادداشت‌هایم',[note]).rows.length,1)
  const reminder=ask('فردا ساعت ده یادم بنداز')
  assert.equal(reminder.kind,'reminder')
  assert.match(reminder.source,/نمونه/)
  assert.equal(ask('همین حالا یک ایمیل بفرست').kind,'help')
})

test('Search includes card details and normalizes Persian letters, accents and digits',()=>{
  assert.equal(normalize('  كِتاب‌  ۲٣  ي '),'کتاب 23 ی')
  const turn={question:'سلام',answer:ask(prompts.meetings)}
  assert.ok(matches([turn],'مديران شعب'))
  assert.ok(matches([turn],'سَلام'))
  assert.ok(matches([turn],'۱۴۰۵'))
  assert.equal(matches([turn],'اصفهان'),false)
})

test('Persian voice notes preserve the original body',()=>{
  const note=ask('يادداشت كُن: جلسهٔ ٢ را لغو کن!')
  assert.equal(note.rows[0].title,'جلسهٔ ٢ را لغو کن!')
  assert.equal(ask('يادداشت‌بگير، خرید').rows[0].title,'خرید')
  assert.equal(ask('يادداشت كن.').next,prompts.note)
})

test('Numeric follow-ups respect dates and filtered meetings',()=>{
  const all=ask(prompts.meetings)
  const second=ask('جلسه ٢ با کیه؟',[all])
  assert.equal(second.selected,1)
  assert.equal(ask('برای جلسه ٣ چی آماده کنم؟',[second]).selected,2)
  assert.equal(ask('جلسه ٢٧ فروردین با کیه؟',[all]).selected,2)
  assert.equal(ask('جلسه ١٢ فروردین با کیه؟',[all]).kind,'help')
  const week=ask('فقط ٧ روز آینده',[all])
  assert.equal(week.rows.length,1)
  for(const n of ['٠','٢','٤'])
    assert.equal(ask(`جلسه ${n} با کیه؟`,[week]).kind,'help')
})

test('Unsupported actions cannot trigger sample answers',()=>{
  const all=ask(prompts.meetings)
  for(const q of ['جلسه دوم رو لغو کن','جلسه ٢ رو جابه‌جا کن',
    'گزارش امروز رو بفرست','یادداشت‌هایم را حذف کن'])
    assert.equal(ask(q,[all]).kind,'help',q)
})

test('Rows from an earlier answer still open after a topic change',()=>{
  const all=ask(prompts.meetings)
  const other=ask(prompts.progress,[all])
  assert.equal(ask(all.rows[2].ask,[all,other]).selected,2)
  assert.equal(ask('جلسهٔ دوم با کیه؟',[all]).selected,1)
  assert.equal(ask('اولویت طراحی صفحهٔ فرود چیه؟',[all]).kind,'progress')
  assert.equal(ask('گزارش امروز چند تا کار داشت؟',[all]).kind,'report')
})
