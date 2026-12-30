import {WarningIcon} from '../WarningIcon'
import {SlidingTabs} from './SlidingTabs'
import {Badge} from './Indicators'
import {useRef,useState} from 'react'
import {Bell,BellRing,CalendarDays,CheckCheck,ChevronLeft,ListChecks} from '../icons'
import {Poster} from '../art/Poster'
import {clockMinutes,clockText,labelDay,today} from '../calendar/dates'
import {alertMinute,notificationStartDay,reminderKey} from '../calendar/reminders'
import type {Task} from '../calendar/schedule'
import type {OpenSheet} from '../calendar/actions'
import type {Pal} from '../companions'
import {persian} from '../model'
import {Layer} from './Layer'
import type {SectionProps} from './Sections'

type Entry={
  key:string
  minute:number
  unread:boolean
} & (
  | {type:'reminder',item:Task}
  | {type:'reply',thread:number,index:number,pal:Pal,preview:string}
)

export function notificationEntries({chat,work,pals,mascot}:SectionProps){
  const {recent,dismissed,day}=work.planner
  const rows:Entry[]=recent.map(item=>{
    const key=reminderKey(item)
    return {key,type:'reminder',item,minute:alertMinute(item),unread:!dismissed.has(key)}
  })
  for(const thread of chat.threads){
    const notice=thread.notification
    const pal=pals[thread.agent]??mascot
    if(!notice||!work.options(thread.agent).notify)continue
    const {index,receivedAt}=notice
    const date=today(receivedAt)
    const turn=thread.turns[index]
    if(!turn||date<notificationStartDay(day))continue
    rows.push({
      key:'reply-'+thread.id+'-'+index,type:'reply',thread:thread.id,index,
      pal,preview:turn.answer.text,unread:thread.unread,minute:date*1440+clockMinutes(receivedAt)
    })
  }
  return rows.sort((a,b)=>b.minute-a.minute)
}

export function NotificationBell({count,show}:{count:number,show:()=>void}){
  const label=count?'اعلان‌ها، '+persian(count)+' خوانده‌نشده':'اعلان‌ها'
  return <button type="button" className="open-notifications"
    aria-label={label} aria-haspopup="dialog" onClick={show}>
    <Bell size={22} strokeWidth={1.8} aria-hidden/>
    <span>اعلان‌ها</span>
    {count>0?<Badge className="menu-count">{count>99?'۹۹+':persian(count)}</Badge>:<ChevronLeft size={18} aria-hidden/>}
  </button>
}

function EntryBody({entry,planner}:{entry:Entry,planner:SectionProps['work']['planner']}){
  if(entry.type==='reply')return <>
    <span className="list-portrait" data-color={entry.pal.color} aria-hidden><Poster look={entry.pal}/></span>
    <span className="notice-text">
      <strong><bdi>{entry.pal.name}</bdi></strong>
      <span dir="auto">{entry.preview}</span>
    </span>
  </>
  const {item}=entry
  const event=item.kind==='event'
  const Icon=event?CalendarDays:ListChecks
  const day=item.date===planner.day?'امروز':item.date===planner.day+1?'فردا':labelDay(item.date,planner.system)
  return <>
    <span className="notice-symbol" data-event={event} aria-hidden><Icon size={22} strokeWidth={1.8}/></span>
    <span className="notice-text">
      <strong><bdi>{item.title}</bdi></strong>
      <span>{event?'رویداد':'کار'} · {day}، {item.start===undefined?'تمام روز':clockText(item.start)}</span>
    </span>
  </>
}

type CenterProps=SectionProps & {entries:Entry[],close:()=>void,open:OpenSheet}

export function NotificationCenter({entries,work,chat,close,open,still}:CenterProps){
  const {planner}=work
  const [onlyUnread,filter]=useState(false)
  const filters=useRef<HTMLDivElement>(null)
  const unread=entries.filter(row=>row.unread)
  const visible=onlyUnread?unread:entries
  const groups=new Map<number,Entry[]>()
  for(const entry of visible){
    const date=Math.floor(entry.minute/1440)
    if(!groups.has(date))groups.set(date,[])
    groups.get(date)!.push(entry)
  }

  function markAll(){
    const replies=new Map<number,number>()
    const reminders:Task[]=[]
    for(const row of unread){
      if(row.type==='reply')replies.set(row.thread,row.index)
      else reminders.push(row.item)
    }
    chat.readReplies(replies)
    planner.acknowledge(reminders)
    filters.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
  }

  function select(row:Entry){
    if(row.type==='reminder'){
      if(row.unread)planner.acknowledge([row.item])
      open({type:'details',item:row.item})
      return
    }
    chat.resume(row.thread,row.index)
    close()
  }

  return <Layer title="اعلان‌ها" className="notification-sheet" still={still} close={close}>
    {entries.length>0&&<div className="notice-tools">
      <SlidingTabs ref={filters} label="نمایش اعلان‌ها">
        <button type="button" aria-pressed={!onlyUnread} onClick={()=>filter(false)}>همه</button>
        <button type="button" aria-pressed={onlyUnread} onClick={()=>filter(true)}>خوانده‌نشده</button>
      </SlidingTabs>
      {unread.length>0&&<button type="button" className="read-notices" onClick={markAll}>
        <CheckCheck size={18} aria-hidden/>خواندن همه
      </button>}
      <span className="sr-text" role="status" aria-atomic="true">
        {unread.length?persian(unread.length)+' اعلان خوانده‌نشده':'همهٔ اعلان‌ها را خواندی'}
      </span>
    </div>}
    {planner.readTemporary&&<p className="issue" role="alert"><WarningIcon/>ذخیرهٔ وضعیت خواندن ممکن نیست. با بارگذاری دوباره ممکن است این اعلان‌ها برگردند.</p>}
    {!visible.length&&<div className="notices-empty">
      <span className="notice-emblem" aria-hidden>{onlyUnread?<CheckCheck/>:<BellRing/>}</span>
      <strong>{onlyUnread?'همهٔ اعلان‌ها را خواندی':'هنوز اعلانی نداری'}</strong>
      {!onlyUnread&&<p>یادآورهای تقویم و پاسخ‌های تازهٔ دستیارها را اینجا می‌بینی.</p>}
    </div>}
    {[...groups].map(([date,rows])=><section key={date} className="notice-group">
      <h3>{date===planner.day?'امروز':date===planner.day-1?'دیروز':labelDay(date,planner.system)}</h3>
      {rows.map(row=><button key={row.key} type="button" className="notice-row"
        data-unread={row.unread} data-kind={row.type} onClick={()=>select(row)}>
        <EntryBody entry={row} planner={planner}/>
        <span className="notice-meta">
          <time>{clockText(row.minute-date*1440)}</time>
          {row.unread?<Badge className="notice-unread" label="خوانده‌نشده"/>:<ChevronLeft size={14} aria-hidden/>}
        </span>
      </button>)}
    </section>)}
  </Layer>
}
