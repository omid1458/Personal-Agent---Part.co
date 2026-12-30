import {WarningIcon} from '../WarningIcon'
import {Badge} from './Indicators'
import {launch} from './launch'
import type {ReactNode} from 'react'
import {
  CalendarCheck2,CalendarDays,ChevronLeft,CircleCheck,Clock3,Cloud,Library,Lightbulb,
  Newspaper,NotebookText,UserRound,SquareCheck,ChartNoAxesColumn
} from '../icons'
import {useAtmosphere} from '../atmosphere/Atmosphere'
import {persian} from '../model'
import type {OpenSheet} from '../calendar/actions'
import {clockText,labelDay,labelMonth,parts} from '../calendar/dates'
import {finish,onDay} from '../calendar/schedule'
import {Layer} from './Layer'
import type {SectionProps} from './Sections'
import {titles,type Workspace} from './workspace'

export function LibraryIcon({size=24}:{size?:number}){
  return <Library className="library-glyph" size={size} aria-hidden/>
}

export const tools=[
  ['tasks',SquareCheck,'پیگیری و انجام کارها'],
  ['feed',Newspaper,'گزارش‌ها و خبرهای تیم'],
  ['ideas',Lightbulb,'پیشنهاد برای گفت‌وگو'],
  ['library',LibraryIcon,'پیام‌های ذخیره‌شده و یادداشت‌ها']
] as const
const greetings={
  dawn:'صبح زودت بخیر',morning:'صبح بخیر',noon:'ظهر بخیر',
  afternoon:'عصرت بخیر',dusk:'غروب بخیر',night:'شب به‌خیر'
}

type HomeProps={
  data:SectionProps
  menu:(button:HTMLElement)=>void
  menuOpen:boolean
  avatar:ReactNode
  unread:number
  open:OpenSheet
  brief:(target:HTMLElement)=>void
}

function agenda(work:Workspace){
  const {items,day,now}=work.planner
  const today=onDay(items,day)
  const tasks=today.filter(item=>item.kind!=='event')
  const done=tasks.filter(item=>item.done).length
  const events=today.length-tasks.length
  const next=today.find(item=>!item.done && item.start!==undefined && finish(item)>now%1440)
    ??today.find(item=>!item.done && item.start===undefined)
    ??tasks.find(item=>!item.done)
  return {today,events,done,total:tasks.length,next}
}

export function Home({data,menu,menuOpen,avatar,unread,open,brief}:HomeProps){
  const {chat,work}=data
  const {day,system,showDay,temporary}=work.planner
  const {period}=useAtmosphere()
  const {today,events,done,total,next}=agenda(work)
  const notes=chat.threads.flatMap(t=>t.turns.filter(turn=>turn.answer.kind==='note')).sort((a,b)=>b.time-a.time)
  function calendar(){
    showDay(day)
    work.visit('calendar')
  }
  function showNote(){
    work.showCollection('notes')
    work.visit('library')
  }
  return <div className="dashboard">
    <header className="greeting">
      <div className="welcome-copy">
        <h1 tabIndex={-1}><span>{greetings[period]}،</span> <bdi>{work.account.nickname}</bdi></h1>
        <p>خلاصهٔ برنامهٔ امروزت</p>
      </div>
      <button type="button" className="round home-menu-trigger" aria-haspopup="dialog" aria-expanded={menuOpen}
        aria-label={'منوی پروفایل '+work.account.nickname+(unread?'، '+persian(unread)+' اعلان خوانده‌نشده':'')}
        onClick={event=>menu(event.currentTarget)}>
        {avatar}
        {unread>0&&<Badge className="bell-count">{unread>99?'۹۹+':persian(unread)}</Badge>}
      </button>
    </header>
    <div className="widgets">
      <button type="button" className="widget attention" aria-haspopup="dialog" onClick={({currentTarget})=>launch(currentTarget,()=>{
        if(next)open({type:'details',item:next},currentTarget)
        else brief(currentTarget)
      })}>
        <strong>برنامهٔ امروز<Clock3 size={17} aria-hidden/></strong>
        {next?<bdi className="next-time">{next.start===undefined?'تمام روز':clockText(next.start)}</bdi>:
          <span className="widget-detail">{today.length?'برنامه‌ها تمام شدند':'امروز برنامه‌ای نداری'}</span>}
        {next?<span className="paper"><bdi>{next.title}</bdi></span>:
          <span className="free-day"><CalendarCheck2 className="free-day-icon" size={39} aria-hidden/></span>}
      </button>
      <button type="button" className="widget daily" aria-haspopup="dialog" onClick={({currentTarget})=>launch(currentTarget,()=>brief(currentTarget))}>
        <strong>مرور روز<ChartNoAxesColumn size={17} aria-hidden/></strong>
        <span className="daily-totals">
          <span><b>{persian(total)}</b> کار</span>
          <span><b>{persian(events)}</b> رویداد</span>
        </span>
        {temporary?<span className="storage-alert"><WarningIcon/>ذخیرهٔ موقت</span>:
          <span className="daily-progress">
            {total?persian(done)+' از '+persian(total)+' انجام شده':'امروز کاری نداری'}
            {total>0&&<span aria-hidden><i style={{width:100*done/total+'%'}}/></span>}
          </span>}
      </button>
      <button className="widget day-widget" type="button" onClick={e=>launch(e.currentTarget,calendar)}>
        <strong>تقویم<CalendarDays size={17} aria-hidden/></strong>
        <span className="date-display">
          <b>{persian(parts(day,system).day)}</b>
          <span>{labelDay(day,system).split(' ')[0]}<small>{labelMonth(day,system)}</small></span>
        </span>
      </button>
      <button type="button" className="widget note-widget" onClick={({currentTarget})=>launch(currentTarget,showNote)}>
        <strong>یادداشت‌ها<NotebookText size={17} aria-hidden/></strong>
        <span className="widget-detail">{notes.length?persian(notes.length)+' یادداشت':'هنوز یادداشتی نداری'}</span>
        <span className="paper">{notes.length?<bdi>{notes[0].answer.rows?.[0]?.title}</bdi>:
          <span className="paper-lines" aria-hidden/>}</span>
      </button>
    </div>
  </div>
}

export function DailySheet({data,open,close}:{data:SectionProps,open:OpenSheet,close:()=>void}){
  const {work,still}=data
  const {today,events,done,total}=agenda(work)
  return <Layer title="مرور روز" close={close} className="daily-sheet" still={still}>
    <div className="brief-summary">
      <p>{today.length?persian(events)+' رویداد و '+persian(total-done)+' کار باقی‌مانده':'برای امروز برنامه‌ای ثبت نکردی.'}</p>
    </div>
    {today.map(item=><button type="button" className="brief-row" key={item.id}
      onClick={e=>open({type:'details',item},e.currentTarget)}>
      <span>{item.start===undefined?'تمام روز':clockText(item.start)}</span><bdi>{item.title}</bdi>
      {item.done?<CircleCheck size={18} aria-label="انجام شد"/>:<ChevronLeft size={17}/>}
    </button>)}
  </Layer>
}

export function AppGrid({work,settings}:{work:Workspace,settings?:ReactNode}){
  const {display}=useAtmosphere()
  return <div className="app-grid">
    {tools.map(([section,Icon,detail])=>
      <button type="button" key={section} data-destination={section} onClick={()=>work.visit(section)}>
        <Icon size={25}/><strong>{titles[section]}</strong><span>{detail}</span>
      </button>)}
    <button type="button" onClick={()=>display(true)}><Cloud size={25}/><strong>زمان و آب‌وهوا</strong><span>شهر و وضعیت آسمان</span></button>
    {settings&&<div className="tools-profile"><UserRound size={25}/>{settings}</div>}
  </div>
}
