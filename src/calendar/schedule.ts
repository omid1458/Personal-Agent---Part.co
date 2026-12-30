import {latinDigits} from '../model.ts'
import {displayName} from '../duo/names.ts'
import {parts, shiftMonth, type CalendarSystem} from './dates.ts'

export const repeats = {once:'یک‌بار', daily:'هر روز', weekly:'هر هفته', monthly:'هر ماه'}
export const priorities = {high:'زیاد', normal:'عادی', low:'کم'}
export const colors = {iris:'بنفش', lake:'آبی', mint:'سبز', peach:'نارنجی', rose:'صورتی'}
export const kinds = {task:'کار', event:'رویداد'}

export type TaskDraft = {
  title:string
  date?:number
  endDate?:number
  kind?:keyof typeof kinds
  agent:number
  author?:string
  repeat:keyof typeof repeats
  cycle?:CalendarSystem
  until?:number
  start?:number
  end?:number
  priority?:keyof typeof priorities
  reminder?:number
  color?:keyof typeof colors
  project?:string
  notes?:string
  location?:string
  storyId?:number
  origin?:string
  sample?:boolean
}
export type Task = TaskDraft & {
  id:number
  date:number
  done:boolean
  doneOn?:number[]
  skipped?:number[]
}
export type Filters = {
  query:string
  kind?:Task['kind']
  priority?:Task['priority']
  agent?:number
  project?:string
  hideDone?:boolean
}
export const emptyFilters:Filters = {query:''}

export function buildTask(draft:TaskDraft,id:number,day:number):Task{
  return {
    ...draft, title:displayName(draft.title), date:draft.date??day,
    kind:draft.kind??'task', id, done:false
  }
}

export function validate(item:TaskDraft){
  if(!displayName(item.title))return 'عنوان را بنویس.'
  if(!Number.isInteger(item.date)||Math.abs(item.date!)>=1_000_000)return 'یک تاریخ معتبر انتخاب کن.'
  if(item.endDate!==undefined){
    if(item.kind!=='event'||item.repeat!=='once')return 'برای این بازه یک رویداد بدون تکرار انتخاب کن.'
    if(!Number.isInteger(item.endDate)||item.endDate<=item.date!||item.endDate>=1_000_000)
      return 'روز پایان باید بعد از روز شروع باشد.'
  }
  if(item.start!==undefined&&(!Number.isInteger(item.start)||item.start<0||item.start>=1440))
    return 'ساعت شروع را بررسی کن.'
  if(item.end!==undefined&&(item.start===undefined||!Number.isInteger(item.end)||item.end<0||item.end>=1440||
    (item.endDate===undefined&&item.end<=item.start)))
    return 'ساعت پایان باید بعد از شروع باشد.'
  if(item.until!==undefined&&(!Number.isInteger(item.until)||Math.abs(item.until)>=1_000_000||item.until<item.date!))
    return 'پایان تکرار باید در روز شروع یا بعد از آن باشد.'
  return ''
}

function monthsBetween(item:Task,date:number){
  const first=parts(item.date,item.cycle)
  const target=parts(date,item.cycle)
  return (target.year-first.year)*12+target.month-first.month
}

// Each recurrence is calculated from its original date, including months
// after a short month. A missed day never moves the rest of the series.
function atIndex(item:Task,index:number){
  if(item.repeat==='monthly')return shiftMonth(item.date,index,item.cycle)
  return item.date+index*(item.repeat==='weekly'?7:1)
}

function indexOnOrBefore(item:Task,day:number){
  if(item.repeat!=='monthly')return Math.floor((day-item.date)/(item.repeat==='weekly'?7:1))
  const months=monthsBetween(item,day)
  return atIndex(item,months)>day?months-1:months
}

export function occursOn(item:Task,day:number){
  if(day<item.date||item.skipped?.includes(day)||(item.until!==undefined&&day>item.until))return false
  if(item.endDate!==undefined)return day<item.endDate||(day===item.endDate&&item.end!==0)
  switch(item.repeat){
    case 'once':return day===item.date
    case 'daily':return true
    case 'weekly':return (day-item.date)%7===0
    case 'monthly':return atIndex(item,monthsBetween(item,day))===day
  }
}

export function occurrenceFor(item:Task,date:number):Task{
  if(item.endDate!==undefined){
    if(item.start===undefined)return {...item,date}
    return {...item,date,start:date===item.date?item.start:0,end:date===item.endDate?item.end:1440}
  }
  if(item.repeat==='once')return item
  return {...item,date,done:item.doneOn?.includes(date)??false}
}

// The list represents the current or next occurrence. After a series ends
// its final occurrence remains accessible for review.
export function taskForList(item:Task,day:number):Task|undefined{
  if(item.endDate!==undefined)return occurrenceFor(item,occursOn(item,day)?day:item.date)
  if(item.repeat==='once')return item
  const stop=item.until??Infinity
  const index=indexOnOrBefore(item,Math.max(item.date,Math.min(day,stop)))
  let next=index
  let date=atIndex(item,next)
  while(date<=stop){
    if(date>=day&&!item.skipped?.includes(date))return occurrenceFor(item,date)
    date=atIndex(item,++next)
  }
  for(let i=index;i>=0;i--){
    date=atIndex(item,i)
    if(!item.skipped?.includes(date))return occurrenceFor(item,date)
  }
}

function chronological(a:Task,b:Task){
  return (a.start??-1)-(b.start??-1)||Number(a.done)-Number(b.done)||a.id-b.id
}

export function onDay(items:Task[],day:number,hideDone=false){
  return items.filter(item=>occursOn(item,day)).map(item=>occurrenceFor(item,day))
    .filter(item=>!hideDone||!item.done).sort(chronological)
}

export function isOverdue(item:Task,today:number){
  return item.kind!=='event'&&!item.done&&item.date<today
}

export function complete(item:Task,day:number):Task{
  if(!occursOn(item,day)||item.kind==='event')return item
  if(item.repeat==='once')return {...item,done:!item.done}
  const days=item.doneOn??[]
  return {...item,doneOn:days.includes(day)?days.filter(d=>d!==day):[...days,day]}
}

export function omitOccurrence(item:Task,date:number):Task{
  return {...item,skipped:[...(item.skipped??[]),date],doneOn:item.doneOn?.filter(d=>d!==date)}
}

function normalizeQuery(text:string){
  return latinDigits(text).toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/[\p{M}\s\u200c\u200d]/gu,'')
}

export function filterItems(items:Task[],filters:Filters){
  const {kind,priority,agent,project}=filters
  const query=normalizeQuery(filters.query)
  return items.filter(item=>{
    if(kind&&(item.kind??'task')!==kind)return false
    if(priority&&(item.priority??'normal')!==priority)return false
    if(agent!==undefined&&item.agent!==agent)return false
    if(project&&item.project!==project)return false
    if(!query)return true
    return [item.title,item.notes,item.location,item.project,item.author]
      .some(value=>value&&normalizeQuery(value).includes(query))
  })
}

export function finish(item:TaskDraft){
  return item.end??Math.min(1440,(item.start??0)+30)
}

function occupied(items:Task[],draft:Task){
  return onDay(items,draft.date,true).filter(row=>row.id!==draft.id&&row.start!==undefined)
}

export function firstConflict(items:Task[],draft:Task){
  const start=draft.start
  if(start===undefined||draft.done)return
  const firstDay=occurrenceFor(draft,draft.date)
  const clash=occupied(items,firstDay).find(row=>row.start!<finish(firstDay)&&finish(row)>start)
  if(clash||draft.endDate===undefined)return clash
  // Jump directly to an item's next occurrence, even for trips many months long.
  for(const item of items){
    if(item.id===draft.id||item.start===undefined)continue
    let cursor=draft.date+1
    while(cursor<=draft.endDate){
      const row=taskForList(item,cursor)
      if(!row||row.date<cursor||row.date>draft.endDate)break
      if(!row.done&&(row.date<draft.endDate||row.start!<finish(draft)))return row
      cursor=row.date+1
    }
  }
}

export function nextAvailable(items:Task[],draft:Task){
  if(draft.start===undefined||draft.endDate!==undefined)return
  let next=draft.start
  const length=finish(draft)-next
  for(const row of occupied(items,draft)){
    if(row.start!>=next+length)break
    next=Math.max(next,finish(row))
  }
  if(next+length<1440)return next
}

// Absolute minute keys are civil time in Tehran. A pre-alert for tomorrow
// can be due today, even while the selected day is in another month.
export function dueReminders(items:Task[],previous:number,now:number){
  const due:Task[]=[]
  for(const row of items){
    if(row.reminder===undefined||row.sample)continue
    const minute=(row.start??540)-row.reminder
    const day=Math.floor((now-minute)/1440)
    if(day*1440+minute<=previous||!occursOn(row,day)||(row.endDate!==undefined&&day!==row.date))continue
    const occurrence=occurrenceFor(row,day)
    if(!occurrence.done)due.push(occurrence)
  }
  return due
}
