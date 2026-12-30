import {WarningIcon} from '../WarningIcon'
import {useLayoutEffect,useRef,useState} from 'react'
import {
  Bell,CalendarClock,CalendarDays,Check,ChevronLeft,Clock3,Flag,Folder,MapPin,Pencil,Repeat2,
  RotateCcw,Trash2,UserRound
} from '../icons'
import {persian} from '../model'
import {Layer} from '../conversation/Layer'
import type {SectionProps} from '../conversation/Sections'
import type {OpenSheet} from './actions'
import {timeLabel} from './DateGrid'
import {labelDay,parts} from './dates'
import {reminderLabel} from './Editor'
import {reminderKey} from './reminders'
import {isOverdue,occurrenceFor,occursOn,priorities,repeats,type Task} from './schedule'

type Props=SectionProps&{
  item:Task,open:OpenSheet,close:()=>void,visit:(date:number,id?:number)=>void
}

function Location({value}:{value:string}){
  try{
    const url=new URL(value)
    if(url.protocol==='http:'||url.protocol==='https:'){
      return <a href={url.href} target="_blank" rel="noreferrer">باز کردن لینک جلسه · <bdi>{url.host}</bdi></a>
    }
  }catch{ /* Free-form room and building names are displayed verbatim. */ }
  return <bdi>{value}</bdi>
}

export function Details({item,work,still,pals,close,open,visit}:Props){
  const {planner}=work
  const {date,id}=item
  const base=planner.items.find(row=>row.id===id&&occursOn(row,date))
  const [action,setAction]=useState<'edit'|'delete'>()
  const choices=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement|null>(null)
  useLayoutEffect(()=>{
    if(action)choices.current?.querySelector('button')?.focus()
    else trigger.current?.focus()
  },[action])
  if(!base)return <Layer title="برنامه" close={close} still={still} className="calendar-sheet">
    <p role="status">این برنامه دیگر در این روز وجود ندارد.</p>
  </Layer>
  const current=occurrenceFor(base,date)
  const series=base.repeat!=='once'
  const event=base.kind==='event'
  const owner=pals[base.agent]?.name??base.author
  const {system}=planner
  const dayLabel=(day:number)=>labelDay(day,system)+' '+persian(parts(day,system).year)
  const reminder=base.reminder===undefined?undefined:reminderLabel(base.reminder,base.start===undefined)
  function edit(row:Task,single=false){
    open({type:'form',
      draft:single?{...row,repeat:'once',until:undefined}:row,
      original:{id,date:single?date:undefined}
    })
  }
  function apply(single:boolean){
    if(action==='edit'){
      edit(single?current:base!,single)
      return
    }
    planner.remove(id,single?date:undefined)
    close()
  }
  return <Layer title={event?'جزئیات رویداد':'جزئیات کار'} close={close} still={still} className="calendar-sheet cal-inspect">
    <h3 dir="auto" data-tone={base.color??(event?'iris':'mint')}>{base.title}</h3>
    {planner.readTemporary&&reminder&&planner.dismissed.has(reminderKey(current))&&
      <p className="issue" role="alert"><WarningIcon/>وضعیت خواندن یادآور فقط تا بازخوانی صفحه حفظ می‌شود.</p>}
    <div className="cal-fields">
      <button type="button" className="cal-field" onClick={()=>visit(date,id)} aria-label={'نمایش در تقویم، '+dayLabel(date)}>
        <CalendarDays size={19}/>
        <span>{dayLabel(base.endDate!==undefined?base.date:date)}
          {base.endDate!==undefined&&' تا '+dayLabel(base.endDate)}</span>
        <ChevronLeft size={17}/>
      </button>
      <div className="cal-field"><Clock3 size={19}/>{timeLabel(base)}</div>
      {series&&<div className="cal-field"><Repeat2 size={19}/>{repeats[base.repeat]}
        {base.until!==undefined?' تا '+dayLabel(base.until):''}</div>}
      {reminder&&<div className="cal-field"><Bell size={19}/>یادآور · {reminder}</div>}
      {!event&&<div className="cal-field"><Flag size={19}/>اولویت {priorities[base.priority??'normal']}</div>}
      {base.project&&<div className="cal-field"><Folder size={19}/><bdi>{base.project}</bdi></div>}
      {base.location&&<div className="cal-field"><MapPin size={19}/><Location value={base.location}/></div>}
      {owner&&<div className="cal-field"><UserRound size={19}/><bdi>{owner}</bdi></div>}
    </div>
    {base.notes&&<p className="cal-note" dir="auto">{base.notes}</p>}
    {action?<div className="cal-confirm" role="group" ref={choices} aria-label={action==='edit'?'دامنهٔ ویرایش':'تأیید حذف'}>
      <strong>{action==='edit'?'کدام نوبت را ویرایش می‌کنی؟':series?'کدام نوبت حذف شود؟':'این برنامه حذف شود؟'}</strong>
      <button type="button" onClick={()=>setAction(undefined)}>انصراف</button>
      {series&&<button type="button" data-danger={action==='delete'} onClick={()=>apply(true)}>فقط این نوبت</button>}
      <button type="button" data-danger={action==='delete'} onClick={()=>apply(false)}>{series?'همهٔ نوبت‌ها':'حذف'}</button>
    </div>:<div className="cal-detail-actions">
      {!event&&<button type="button" className="cal-primary" onClick={()=>{planner.toggle(id,date);close()}}>
        {current.done?<RotateCcw size={19}/>:<Check size={19}/>}{current.done?'بازگرداندن به کارها':'انجام شد'}
      </button>}
      {isOverdue(current,planner.day)&&<button type="button" className="cal-move-today"
        onClick={()=>edit({...current,date:planner.day},series)}>
        <CalendarClock size={18}/>انتقال به امروز
      </button>}
      <button type="button" onClick={e=>{
        if(!series)return edit(base)
        trigger.current=e.currentTarget
        setAction('edit')
      }}><Pencil size={17}/>ویرایش</button>
      <button type="button" data-danger="true" onClick={e=>{
        trigger.current=e.currentTarget
        setAction('delete')
      }}><Trash2 size={17}/>حذف</button>
    </div>}
  </Layer>
}
