import {latinDigits,persian} from '../model.ts'
import {calendarReply,type CalendarContext} from '../calendar/chat.ts'
import type {ParsedPlan} from '../calendar/parse.ts'

export const prompts={
  appointment:'برای امروز ساعت ۱۰ یک جلسه با خانم حبیبی کیا تنظیم کن.',
  meetings:'دو ماه آینده در مشهد چه جلسه‌هایی دارم؟',
  progress:'طراحی صفحهٔ فرود تمام شده؟',
  report:'گزارش امروز تیم محصول را بده',
  note:'یادداشت کن پیگیری طرح صفحهٔ فرود',
  first:'جلسهٔ اول با کیه؟',
  prepare:'برای این جلسه چه چیزی آماده کنم؟'
}

// The spoken summary stays short. Dates and longer details stay in the cards.
export const lines={
  question:prompts.meetings,
  appointment:'پیش‌نویس جلسه آماده‌ست. زمان و نام شرکت‌کننده رو بررسی کن.',
  meetings:'در دو ماه آینده سه جلسه در مشهد داری. اولین جلسه سه روز دیگه، ساعت ده صبحه.',
  week:'در هفت روز آینده یک جلسه در مشهد داری، با مدیران شعب.',
  branches:'جلسه با مدیران شعب خراسانه. قراره عملکرد فروش رو مرور کنید.',
  product:'تیم محصول منتظرته تا دربارهٔ نقشهٔ راه تصمیم بگیرید.',
  design:'تیم طراحی نسخهٔ جدید رو در این جلسه ارائه می‌ده.',
  prep:'گزارش فروش سه‌ماهه و مقایسهٔ شعب را همراه داشته باش.',
  prepProduct:'اولویت‌های فصل بعد و برآورد زمان تیم محصول را آماده کن.',
  prepDesign:'فهرست بازخوردهای کاربران و نسخهٔ قبلی طرح را بیاور.',
  needNote:'بعد از «یادداشت کن» متنت را بگو.',
  noNotes:'هنوز یادداشتی در این چت نداری. بگو «یادداشت کن» و بعد متنت را بگو.',
  progress:'طراحی صفحهٔ فرود آمادهٔ بررسیه. تأیید نهایی مدیر محصول باقی مونده.',
  report:'تیم محصول امروز سه کار رو تموم کرده. یک تصمیم هم به تأیید تو نیاز داره.',
  note:'یادداشتت رو در همین گفت‌وگو نگه داشتم.',
  notes:'این‌ها یادداشت‌های همین گفت‌وگو هستن.',
  reminder:'پیش‌نویس یادآوری آماده است. می‌تونی اینجا مرورش کنی.',
  hello:'سلام! از برنامهٔ جلسه‌ها، کارهای تیم یا گزارش امروز بپرس.',
  help:'برای امتحان کردن این نمونه، از جلسه‌های مشهد یا وضعیت طراحی بپرس.'
}
export type Clip=keyof typeof lines
type Kind='appointment'|'meetings'|'details'|'prep'|'progress'|'report'|'note'|'notes'|'reminder'|'help'|'hello'
export type Row={title:string, detail:string, ask?:string}
export type Reply={
  kind:Kind|'calendar'
  text:string
  clip:Clip
  spoken?:string
  plan?:ParsedPlan
  calendarDay?:number
  period?:'week'|'month'
  source?:string
  rows?:Row[]
  next?:string
  meetings?:number[]
  selected?:number
}
export type Turn={
  question:string
  via:'voice'|'example'|'text'
  answer:Reply
}

export function normalize(value:string){
  return latinDigits(value).toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/\p{M}/gu,'').replace(/[\s\u200c\u200d،؟؛.!?]+/gu,' ').trim()
}

export function matchingText({question,answer}:Turn,term:string){
  if(!term)return question
  const details=answer.rows?.flatMap(row=>[row.title,row.detail])??[]
  return [question,answer.text,...details,answer.source??''].find(value=>normalize(value).includes(term))
}

export function matches(turns:Turn[],query:string){
  const term=normalize(query)
  return !term||turns.some(turn=>matchingText(turn,term)!==undefined)
}

const meetings=[
  {offset:3,hour:'۱۰:۰۰',title:'مدیران شعب',room:'دفتر مشهد، اتاق سرو',clip:'branches',
    prep:'prep'},
  {offset:19,hour:'۱۴:۳۰',title:'نقشهٔ راه محصول',room:'دفتر مشهد، اتاق توس',clip:'product',
    prep:'prepProduct'},
  {offset:44,hour:'۰۹:۰۰',title:'ارائهٔ تیم طراحی',room:'استودیوی مشهد، طبقهٔ دوم',clip:'design',
    prep:'prepDesign'}
] as const
const ordinals=['اول','دوم','سوم']
const dates=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{
  day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Tehran'
})
function dateOf(index:number,start:number){
  return dates.format(start+meetings[index].offset*86400000)
}
const calendar='تقویم نمونهٔ مشهد'
const help:Reply={kind:'help',clip:'help',text:lines.help,next:prompts.meetings}

// Keep the editable onboarding example separate from calendar lookups. A
// changed time or guest must never silently retrieve the Mashhad agenda.
function appointment(q:string):Reply{
  const parsed=/^(?:برای )?(امروز|فردا) ساعت (ده|\d{1,2})(?::(\d{2}))? (?:یک |یه )?جلسه با ([\p{L} -]{1,60}?) (?:تنظیم|هماهنگ|ست) کن$/u.exec(q)
  if(!parsed)return {...help,text:'برای پیش‌نویس جلسه، روز، ساعت و نام شرکت‌کننده را مثل نمونه بنویس.',next:prompts.appointment}
  const [,day,value,minute='00',guest]=parsed
  const hour=value==='ده'?10:Number(value)
  if(hour>23||Number(minute)>59||!/[\p{L}]/u.test(guest))return {...help,next:prompts.appointment}
  const time=persian(String(hour).padStart(2,'0')+':'+minute)
  return {
    kind:'appointment',clip:'appointment',text:lines.appointment,
    rows:[{title:'جلسه با '+guest,detail:day+'، ساعت '+time}],
    source:'پیش‌نویس نمونه در این چت · دعوت‌نامه‌ای ارسال نشده'
  }
}

function schedule(ids:number[],start:number):Reply{
  const clip=ids.length===1?'week':'meetings'
  return {kind:'meetings',clip,text:lines[clip],source:calendar,meetings:ids,next:prompts.first,
    rows:ids.map((index,i)=>({
      title:meetings[index].title,
      detail:dateOf(index,start)+'، ساعت '+meetings[index].hour,
      ask:'جزئیات جلسهٔ '+ordinals[i]+' را بگو'
    }))}
}

function details(index:number,ids:number[],start:number):Reply{
  const item=meetings[index]
  return {kind:'details',selected:index,meetings:ids,clip:item.clip,text:lines[item.clip],
    source:calendar,rows:[
      {title:item.title,detail:dateOf(index,start)+'، ساعت '+item.hour},
      {title:'محل برگزاری',detail:item.room}
    ],next:prompts.prepare}
}

const unsupported=/(?:^| )(?:(?:لغو|کنسل|حذف|پاک|رزرو|جا ?به ?جا|جابجا|ارسال|ایمیل) ب?کن|تغییر بده|بفرست)(?:ید)?(?= |$)/u
const persianDate=/(?:^| )0?(\d{1,2} (?:فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)(?: \d{4})?)(?= |$)/u

// A day and month take priority over a numeric position in a meeting list.
function meetingIndex(q:string,ids:number[],start:number){
  const day=persianDate.exec(q)?.[1]
  if(day){
    return ids.findIndex(id=>{
      const date=normalize(dateOf(id,start))
      return date===day||date.replace(/ \d{4}$/,'')===day
    })
  }
  const number=/(?:^| )جلسه (?:شماره )?(\d+)(?: ?(?:ام|م))?(?= |$)/u.exec(q)?.[1]
  if(number!==undefined)return Number(number)-1
  const named=ids.findIndex(i=>q.includes(normalize(meetings[i].title)))
  if(named>=0)return named
  const words=q.split(' ')
  const position=ordinals.findIndex(word=>words.some(w=>w===word||w===word+'ی'||w===word+'ین'))
  return position<0?undefined:position
}

export function respond(raw:string,previous:Reply[]=[],start=Date.now(),context?:CalendarContext):Reply{
  const q=normalize(raw)
  const last=previous.at(-1)
  if(/^یادداشت ?(?:کن|بگیر)(?:ید)?(?=[ :]|$)/u.test(q)){
    // Only strip command words. Keep the original spelling and digits in the note.
    const word=/^\P{L}*[\p{L}\p{M}]+/u
    const fromVerb=q.startsWith('یادداشت ')?raw.replace(word,''):raw
    const text=fromVerb.replace(word,'').replace(/^[\s\u200c\u200d،:؛.!؟?]+/u,'').trim()
    if(!text)return {...help,text:lines.needNote,clip:'needNote',next:prompts.note}
    return {kind:'note',text:lines.note,clip:'note',rows:[{title:text,detail:'در همین گفت‌وگو'}],next:'یادداشت‌هایم را نشان بده'}
  }
  if(unsupported.test(q))return help
  if(q.includes('یادداشت')){
    const rows=previous.filter(a=>a.kind==='note').flatMap(a=>a.rows??[])
    if(!rows.length)return {...help,text:lines.noNotes,clip:'noNotes',next:prompts.note}
    return {kind:'notes',text:lines.notes,clip:'notes',rows}
  }
  if(context){
    const reply=calendarReply(raw,q,context)
    // Keep the guided voice example available only for its own prompt.
    const example=q===normalize(prompts.meetings)&&reply?.rows?.length===0
    if(reply&&!example)return reply
  }
  if(/یادآور|یاداوری|یادم|یاد آوری|یاد اوری/.test(q)){
    return {kind:'reminder',text:lines.reminder,clip:'reminder',source:'پیش‌نویس نمونه · بدون ارسال اعلان',
      rows:[{title:raw.trim(),detail:'ذخیره در این گفت‌وگو'}]}
  }
  if(q.includes('جلسه')&&/(?:^| )(?:تنظیم|هماهنگ|ست) کن(?= |$)|^برای (امروز|فردا) ساعت .+ جلسه با /u.test(q))return appointment(q)
  if(/تهران|تغییر بده|کنسل|لغو|حذف/.test(q))return help
  const week=/(?:^| )(?:هفته اول|هفت روز|7 روز|یک هفته)(?= |$)/u.test(q)
  const calendarQuery=/مشهد|جلسه|تقویم|رویداد|mashhad/.test(q)
  const teamQuery=/گزارش|وضعیت|لندینگ|صفحه فرود|تسک|پیشرفت|landing/.test(q)
  if(calendarQuery||(last?.meetings&&!teamQuery)){
    if(week)return schedule([0],start)
    const ids=last?.meetings??[0,1,2]
    const index=meetingIndex(q,ids,start)
    if(index!==undefined&&ids[index]===undefined)return help
    const selected=index===undefined?last?.selected:ids[index]
    if(selected!==undefined&&/آماده|ببرم|قدم بعد|گام بعد|لازم/.test(q)){
      const clip=meetings[selected].prep
      return {kind:'prep',clip,text:lines[clip],source:calendar,
        meetings:ids,selected,next:'همهٔ جلسه‌های مشهد'}
    }
    if(index!==undefined)return details(ids[index],ids,start)
    if(last?.meetings&&/کجاست|کجاس|ساعت چند|با کی|جزئیات|آدرس|چه ساعتی/.test(q)&&!q.includes('مشهد'))
      return details(selected??ids[0],ids,start)
    if(calendarQuery)return schedule([0,1,2],start)
  }
  if(/گزارش|خلاصه روز/.test(q)){
    return {kind:'report',text:lines.report,clip:'report',source:'گزارش نمونهٔ سایجکت',
      rows:[
        {title:'مدیریت محصول',detail:'دو مصاحبهٔ کاربری جمع‌بندی شد.'},
        {title:'طراحی محصول',detail:'طرح صفحهٔ فرود برای بررسی آماده است.'}
      ],next:prompts.progress}
  }
  if(/طراحی|لندینگ|صفحه فرود|تسک|وضعیت کار|پیشرفت|landing/.test(q)){
    return {kind:'progress',text:lines.progress,clip:'progress',source:'کارتامون · پروژهٔ نمونه',
      rows:[{title:'طراحی محصول',detail:'وایرفریم، طراحی و نمونهٔ تعاملی تکمیل شد.'},
        {title:'در انتظار تصمیم',detail:'تأیید نسخهٔ نهایی پیش از تحویل به توسعه.'}],next:prompts.report}
  }
  if(/^(سلام|درود|وقت بخیر)/.test(q))return {kind:'hello',text:lines.hello,clip:'hello',next:prompts.meetings}
  return help
}
