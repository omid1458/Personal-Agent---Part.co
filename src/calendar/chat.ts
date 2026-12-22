import type {Reply} from '../conversation/assistant.ts'
import {persian} from '../model.ts'
import {clockText,labelDay,monthStart,shiftMonth,weekStart,type CalendarSystem} from './dates.ts'
import {parsePlan,queryRange,querySpan,type ParsedPlan} from './parse.ts'
import {onDay,repeats,type Task} from './schedule.ts'

export type CalendarContext={items:Task[],day:number,system?:CalendarSystem}

function describe(date:number,day:number,system?:CalendarSystem){
  if(date===day)return 'امروز'
  if(date===day+1)return 'فردا'
  if(date===day+2)return 'پس‌فردا'
  return labelDay(date,system)
}

export function wantsReminder(raw:string){
  return /یاد[\s‌]*[اآ]ور|یادم/.test(raw)
}

function proposed(plan:ParsedPlan,raw:string,{day,system}:CalendarContext):Reply{
  const event=plan.kind==='event'
  const title=plan.title||(event?'رویداد بدون عنوان':'کار بدون عنوان')
  const date=describe(plan.date,day,system)+(plan.endDate!==undefined?' تا '+describe(plan.endDate,day,system):'')
  const time=plan.start===undefined?'تمام روز':'ساعت '+clockText(plan.start)
  const end=plan.end===undefined?'':' تا '+clockText(plan.end)
  const repeat=plan.repeat==='once'?'':' · '+repeats[plan.repeat]
  const place=plan.location?' · '+plan.location:''
  const alert=plan.reminder?' · یادآور '+persian(plan.reminder)+' دقیقه قبل':''
  const detail=date+'، '+time+end+repeat+place+alert
  const text=plan.problem??'پیش‌نویس '+(event?'رویداد':'کار')+' آماده است. قبل از ثبت، جزئیاتش را بررسی کن.'
  return {
    kind:event?'appointment':wantsReminder(raw)?'reminder':'calendar',
    text,clip:event?'appointment':'reminder',spoken:plan.problem??(text+' '+title+'، '+detail),
    plan,rows:[{title,detail}],
    source:event?'تقویم شخصی · بدون ارسال دعوت‌نامه':'تقویم شخصی'
  }
}

function queryWindow(q:string,day:number,system:CalendarSystem){
  if(/(?:^| )(دیروز|پریروز)(?: |$)/.test(q)){
    const first=day-(q.includes('پریروز')?2:1)
    return {first,end:first+1,month:false}
  }
  const span=querySpan(q)
  if(!span||/شنبه|جمعه|امروز|امشب|فردا/.test(q)){
    const range=queryRange(q,day)
    if(!range)return
    return {...range,month:range.end-range.first>7}
  }
  const {unit,count,rolling,offset}=span
  if(count>365||(unit==='ماه'&&count>12)||(unit==='هفته'&&count>52))return
  const month=unit==='ماه'
  if(rolling){
    const last=month?shiftMonth(day,count,system):day+count*(unit==='هفته'?7:1)
    return {first:day,end:last+1,month}
  }
  if(month){
    const first=shiftMonth(monthStart(day,system),offset,system)
    return {first,end:shiftMonth(first,1,system),month}
  }
  const first=unit==='هفته'?weekStart(day)+7*offset:day+offset
  return {first,end:first+(unit==='هفته'?7:1),month}
}

function lookup(q:string,{items,day,system='persian'}:CalendarContext):Reply|undefined{
  if(/گزارش|خلاصه روز|وضعیت|لغو|حذف|جابه جا|تغییر بده/.test(q))return
  const explicit=/تقویم|برنامه|کارها|کار های|تسک ها|چه کار|قرارهام|چی دارم/.test(q)
  const events=/جلسه|جلسات|میتینگ|ملاقات|رویداد|قرار/.test(q)
  const dateMention=/امروز|دیروز|پریروز|امشب|فردا|شنبه|جمعه|هفته|ماه|روز بعد|روز آینده|\d+[/\-]\d+|\d+ (فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/.test(q)
  if(!explicit&&!(events&&(dateMention||/دارم|داریم/.test(q))))return
  if(!dateMention&&!/دارم|تقویم|نشون بده|نشان بده|بگو|لیست/.test(q))return
  const window=queryWindow(q,day,system)
  if(!window){
    const text='تاریخ را متوجه نشدم. روز یا ماه را دوباره بنویس.'
    return {kind:'calendar',text,clip:'help',spoken:text}
  }
  const {first,end,month}=window
  const hideDone=/باز|مانده|مونده|انجام نشده|ناتمام/.test(q)
  const tasks=/کارها|کار های|چه کار|تسک/.test(q)
  const place=q.match(/(?:^| )(مشهد|تهران|شیراز|اصفهان|کیش|تبریز|یزد|کرمان|قم|کرج|رشت|اهواز)(?= |$)/)?.[1]
    ??items.find(item=>item.location&&q.includes(item.location))?.location
  const appointments=items.filter(item=>{
    if(tasks!==events&&(item.kind==='event')!==events)return false
    return !place||item.location?.includes(place)||item.title.includes(place)
  })
  const list:Task[]=[]
  const trips=new Set<number>()
  for(let date=first;date<end;date++){
    for(const row of onDay(appointments,date,hideDone)){
      if(trips.has(row.id))continue
      if(row.endDate!==undefined)trips.add(row.id)
      list.push(row)
    }
  }
  const rows=list.slice(0,6).map(item=>({
    title:item.title,
    detail:describe(item.date,day,system)+'، '+(item.start===undefined?'تمام روز':clockText(item.start))
      +(item.endDate!==undefined&&item.endDate>item.date?' تا '+describe(item.endDate,day,system):'')
      +(item.location?' · '+item.location:'')+(item.done?' · انجام شد':'')
  }))
  const noun=events&&!tasks?'رویداد':tasks&&!events?'کار':'برنامه'
  const text=list.length?persian(list.length)+' '+noun+' در تقویمت پیدا کردم.'+(list.length>6?' شش مورد اول را می‌بینی.':'')
    :'در این بازه '+(noun==='برنامه'?'برنامه‌ای':noun+'ی')+' نداری.'
  return {kind:'calendar',text,clip:'help',rows,period:month?'month':'week',
    calendarDay:rows.length?list[0].date:first<=day&&day<end?day:first,
    source:place?'تقویم شخصی · '+place:'تقویم شخصی',
    spoken:[text,...rows.slice(0,3).map(row=>row.title+'، '+row.detail)].join(' ')}
}

export function calendarReply(raw:string,q:string,context:CalendarContext){
  const plan=parsePlan(raw,context.day)
  return plan?proposed(plan,raw,context):lookup(q,context)
}
