import test from 'node:test'
import assert from 'node:assert/strict'
import {respond, prompts} from '../src/conversation/assistant.ts'
import {today} from '../src/calendar/dates.ts'
const start=Date.parse('2026-12-22T09:00:00Z')
const day=today(start)
const task={title:'پیگیری بودجه',date:day+1,id:1,agent:-1,done:false,repeat:'once',start:570}
const event={title:'بررسی قراردادها',kind:'event',date:day,id:2,agent:0,done:false,repeat:'weekly',start:840}
const items=[task,event]
const ask=(text,history=[])=>respond(text,history,start,{items,day})

test('calendar reads a named day or an inclusive span without confusing روز with today',()=>{
  assert.equal(ask('برنامهٔ روز ۱۵ دی چیست؟').calendarDay,day+14)
  assert.equal(ask('برای روز ۱۵ دی ماه چه جلسه‌هایی دارم؟').rows.length,1)
  assert.equal(ask('برنامه روز ۲ دی ماه را بگو').calendarDay,day+1)
  assert.equal(ask('برنامه 2026-12-23 را نشان بده').calendarDay,day+1)
  assert.deepEqual(ask('از امروز تا پس‌فردا چه برنامه‌ای دارم؟').rows.map(row=>row.title),[event.title,task.title])
  assert.deepEqual(ask('برنامه از ۲ تا ۴ دی را نشان بده').rows.map(row=>row.title),[task.title])
  assert.deepEqual(ask('برای امروز چه جلساتی دارم؟').rows.map(row=>row.title),[event.title])
  assert.deepEqual(ask('چه جلسه‌هایی دارم؟').rows.map(row=>row.title),[event.title])
  assert.deepEqual(ask('فردا چه جلسه‌هایی دارم؟').rows,[])
  assert.deepEqual(ask('فردا چه جلسه‌هایی در مشهد دارم؟').rows,[])
  assert.equal(ask('فردا چه جلسه‌هایی در مشهد دارم؟').source,'تقویم شخصی · مشهد')
  assert.deepEqual(ask('فردا چه تسک‌هایی دارم؟').rows.map(row=>row.title),[task.title])
  assert.equal(ask('کارهای دیروز را نشان بده').calendarDay,day-1)
})

test('relative week counts and ranges read the requested dates, including place',()=>{
  const records=[{...task,date:day+7,title:'هفته بعد'},{...task,id:5,date:day+14,title:'دو هفته بعد'},
    {...event,id:6,date:day+30,repeat:'once',title:'مرور فروش',location:'دفتر مشهد'},
    {...event,id:7,date:day+25,repeat:'once',title:'مرور طراحی',location:'دفتر تهران'}]
  const query=raw=>respond(raw,[],start,{items:records,day})
  for(const n of ['دو','۲','2']){
    assert.deepEqual(query('برنامه '+n+' هفته بعد را نشان بده').rows.map(row=>row.title),['دو هفته بعد'])
  }
  assert.deepEqual(query('تا دو هفته آینده چه کارهایی دارم؟').rows.map(row=>row.title),['هفته بعد','دو هفته بعد'])
  assert.deepEqual(query(prompts.meetings).rows.map(row=>row.title),['مرور فروش'])
  assert.deepEqual(query('چه جلسه‌هایی در دو ماه آینده در تهران دارم؟').rows.map(row=>row.title),['مرور طراحی'])
  assert.ok(ask('برای ۹۹۹۹۹۹۹۹۹ ماه بعد یه کار با عنوان خرید بساز').plan.problem)
})

test('the first meeting and reminders offer editable calendar drafts, without changing the schedule',()=>{
  const example=ask(prompts.appointment)
  assert.equal(example.kind,'appointment')
  assert.equal(example.plan.title,'جلسه با خانم حبیبی کیا')
  assert.equal(example.plan.start,600)
  assert.equal(example.plan.date,day)
  assert.equal(example.rows[0].detail,'امروز، ساعت ۱۰:۰۰')
  const suggestion=ask('یه تسک برای فردا ساعت ۹ با عنوان بررسی گزارش بساز')
  assert.equal(suggestion.plan.date,day+1)
  assert.equal(suggestion.plan.title,'بررسی گزارش')
  assert.equal(suggestion.plan.kind,'task')
  assert.equal(suggestion.plan.start,540)
  assert.equal(ask('گزارش فروش رو هر شنبه ساعت ۹ یادم بنداز').plan.repeat,'weekly')
  assert.equal(ask('برای فردا ساعت ۲۵ بررسی سفارش رو یادم بنداز').plan.problem.length>0,true)
  assert.equal(items.length,2)
})

test('calendar queries use live dates and exclude unrelated and completed tasks when requested',()=>{
  const trip={...event,repeat:'once',date:day-1,endDate:day+2,location:'مشهد'}
  const reply=respond('برنامه این هفته را نشان بده',[],start,{items:[trip],day})
  assert.equal(reply.rows.length,1)
  assert.match(reply.rows[0].detail,/مشهد/)
  assert.equal(ask('برنامه امروز من چیه؟').rows[0].title,event.title)
  assert.equal(ask('فردا چه کارهایی دارم؟').rows[0].title,task.title)
  assert.equal(ask('چه جلسه‌هایی این هفته دارم؟').rows.length,1)
  assert.equal(ask('این هفته چه برنامه‌هایی دارم؟').rows.length,2)
  assert.equal(ask('تقویم ماه بعد را نشان بده').period,'month')
  assert.equal(ask('پس فردا چه کارهایی دارم؟').calendarDay,day+2)
  assert.equal(ask('فردا چه کارهایی دارم؟').calendarDay,day+1)
  assert.equal(ask('جلسه‌های مشهد را لیست کن').kind,'meetings')
  assert.equal(ask('گزارش امروز تیم را بده').kind,'report')
  assert.equal(ask('وضعیت کار طراحی چطوره؟').kind,'progress')
  assert.equal(ask('یادداشت کن فردا ساعت ۹ یک جلسه با امید تنظیم کن').kind,'note')
  assert.equal(ask('جلسه امروز را لغو کن').kind,'help')
  const answered=respond('کارهای باز فردا',[],start,{items:[{...task,done:true}],day})
  assert.equal(answered.rows.length,0)
})
