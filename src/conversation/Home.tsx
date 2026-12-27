import {useRef,type KeyboardEvent,type ReactNode} from 'react'
import {motion} from 'motion/react'
import {
  ArrowUpLeft,AudioLines,BookOpen,CalendarDays,ChevronLeft,CircleCheck,CloudSun,House,
  LayoutGrid,Lightbulb,Mail,Mic,Newspaper,NotebookText,Plus,Settings2,Sparkles,SquareCheck,Volume2,Square
} from 'lucide-react'
import {useAtmosphere} from '../atmosphere/Atmosphere'
import {persian} from '../model'
import {Stage} from '../art/Stage'
import {newTask,type OpenSheet} from '../calendar/actions'
import {clockText,labelDay,labelMonth,parts} from '../calendar/dates'
import {isOverdue,onDay,type Task} from '../calendar/schedule'
import {Layer} from './Layer'
import type {SectionProps} from './Sections'
import {titles,type Workspace} from './workspace'
import {useVoice} from './useVoice'

const slots=['home','calendar','agent','inbox','apps'] as const
const icons={home:House,calendar:CalendarDays,inbox:Mail,apps:LayoutGrid}
const tools=[
  ['tasks',SquareCheck,'پیگیری و انجام کارها'],
  ['feed',Newspaper,'گزارش‌ها و خبرهای تیم'],
  ['ideas',Lightbulb,'پیشنهاد برای گفت‌وگو'],
  ['library',BookOpen,'پیام‌های ذخیره‌شده و یادداشت‌ها']
] as const
const greetings={
  dawn:'صبح زودت بخیر',morning:'صبح بخیر',noon:'ظهر بخیر',
  afternoon:'عصرت بخیر',dusk:'غروب بخیر',night:'شب بخیر'
}

type DockProps={
  data:SectionProps
  create:(button:HTMLElement)=>void
  navigate:(tab:keyof typeof icons)=>void
  top:()=>void
}

export function Dock({data,create,navigate,top}:DockProps){
  const {chat,work,pals,still}=data
  const {section}=work
  const agent=pals[chat.thread.agent]
  const current=section==='home'||section==='calendar'||section==='inbox'?section:'apps'
  const unread=chat.threads.some(t=>t.unread&&work.options(t.agent).notify)
  const nav=useRef<HTMLElement>(null)
  function move(event:KeyboardEvent<HTMLElement>){
    const buttons=Array.from(nav.current!.querySelectorAll('button'))
    const index=buttons.indexOf(event.target as HTMLButtonElement)
    const keys:Record<string,number>={
      ArrowLeft:(index+1)%slots.length,ArrowRight:(index+slots.length-1)%slots.length,
      Home:0,End:slots.length-1
    }
    const next=keys[event.key]
    if(next===undefined)return
    event.preventDefault()
    buttons[next].focus({preventScroll:true})
  }
  return <nav className="hub-nav" aria-label="بخش‌های آوا" ref={nav} onKeyDown={move}>
    <motion.div className="nav-indicator" aria-hidden initial={false}
      animate={{x:-100*slots.indexOf(current)+'%'}}
      transition={still?{duration:0}:{type:'spring',stiffness:440,damping:35,mass:.82}}/>
    {slots.map(item=>{
      if(item==='agent')return <button key={item} type="button" className="agent-orbit" data-tab={item}
        aria-label={agent?'گفت‌وگو با '+agent.name:'ساخت اولین دستیار'}
        onClick={e=>{
          if(!agent){create(e.currentTarget);return}
          chat.back()
        }}>
        {agent?<span className="dock-pal" data-color={agent.color}>
          <Stage id="friends" pal={agent} compact still={still} expression={chat.expression}/>
        </span>:<Plus aria-hidden size={27}/>}
      </button>
      const Icon=icons[item]
      const selected=current===item
      return <button type="button" key={item} data-tab={item} title={titles[item]}
        aria-label={titles[item]} aria-current={selected?'page':undefined}
        onClick={()=>{
          if(section===item)top()
          else navigate(item)
        }}>
        <motion.span initial={false} animate={{scale:selected&&!still?1.08:1}}
          transition={{type:'spring',stiffness:520,damping:21}}>
          <Icon size={23} strokeWidth={selected?2.16:1.75} aria-hidden/>
          {item==='inbox'&&unread&&<i className="unread-dot"/>}
        </motion.span>
      </button>
    })}
  </nav>
}

export function WeatherChip(){
  const {Icon,city,live,temperature,condition,display}=useAtmosphere()
  return <button className="weather-chip" type="button" onClick={()=>display(true)}
    aria-label={'زمان و آب‌وهوا، '+(live?city:'پیش‌نمایش')+'، '+condition+' '+temperature}>
    <Icon size={20}/>{live?city:condition}
    {temperature&&<bdi>{temperature}</bdi>}
  </button>
}

type HomeProps={
  data:SectionProps
  nickname:string
  open:OpenSheet
  brief:(target:HTMLElement,attention:boolean)=>void
  create:(target:HTMLElement)=>void
}

function agenda(work:Workspace){
  const {items,day,now}=work.planner
  const today=onDay(items,day)
  const pending=today.filter(item=>item.kind!=='event'&&!item.done)
  const events=today.filter(item=>item.kind==='event'&&(item.end??1440)>now%1440)
  const overdue=work.tasks.filter(item=>isOverdue(item,day))
  const attention=[...overdue,...pending.filter(item=>item.priority==='high')]
  const tasks=[...overdue,...pending]
  return {today,events,pending,tasks,attention}
}

export function Home({data,nickname,open,brief,create}:HomeProps){
  const {chat,work,pals}=data
  const {day,system,showDay}=work.planner
  const {period}=useAtmosphere()
  const {today,tasks,attention,events}=agenda(work)
  const date=parts(day,system)
  const agent=pals[chat.thread.agent]
  const urgent=attention.length>0
  const next=urgent?attention[0]:events[0]??tasks[0]
  const [weekday]=labelDay(day,system).split(' ')
  const month=labelMonth(day,system).split(' ')[0]
  function calendar(){
    showDay(day)
    work.visit('calendar')
  }
  return <div className="dashboard">
    <h1 tabIndex={-1}><span>{greetings[period]}،</span><br/><bdi>{nickname}</bdi></h1>
    <div className="widgets">
      <button type="button" className="widget attention" onClick={event=>{
        if(urgent)brief(event.currentTarget,true)
        else if(next)open({type:'details',item:next},event.currentTarget)
        else open(newTask(day),event.currentTarget)
      }}>
        <span className="focus-symbol">{urgent?<Sparkles size={21}/>:next?<CalendarDays size={21}/>:<Plus size={23}/>}</span>
        <span className="focus-copy">
          <strong>{urgent?'نیاز به پیگیری':next?'در ادامهٔ امروز':'برنامهٔ امروز'}
            {urgent&&<b>{persian(attention.length)}</b>}</strong>
          <span>{next?<>{next.start!==undefined&&<><bdi dir="ltr">{clockText(next.start)}</bdi> · </>}<bdi>{next.title}</bdi></>:
            today.length?'وقت آزادت رو برنامه‌ریزی کن':'اولین کار امروزت رو اضافه کن'}</span>
        </span>
        <ChevronLeft size={17} aria-hidden/>
      </button>
      <button type="button" className="widget daily" onClick={e=>brief(e.currentTarget,false)}>
        <AudioLines size={21}/>مرور روز<ArrowUpLeft size={16}/>
      </button>
      <div className="widget shortcuts" role="group" aria-label="دسترسی سریع">
        <button type="button" aria-label="کار جدید" onClick={e=>open(newTask(day),e.currentTarget)}><Plus size={21}/></button>
        <button type="button" aria-label="یادداشت جدید" onClick={e=>{
          if(agent)chat.create(chat.thread.agent,'یادداشت کن ')
          else create(e.currentTarget)
        }}><NotebookText size={19}/></button>
        <button type="button" aria-label="گفت‌وگوی صوتی" onClick={e=>agent?chat.open('talk'):create(e.currentTarget)}><Mic size={19}/></button>
      </div>
      <button className="widget day-widget" type="button" onClick={calendar} aria-label={'تقویم امروز، '+labelDay(day,system)}>
        <span>{weekday}</span><strong>{persian(date.day)}</strong><span>{month}</span>
        <CalendarDays size={18} aria-hidden/>
      </button>
      <button className="widget tasks-widget" type="button" onClick={()=>work.visit('tasks')}>
        <strong>کارها <ArrowUpLeft size={17}/></strong>
        {tasks.slice(0,3).map(task=><span className="tiny-task" key={task.id} data-tone={task.color}>
          <i/><bdi>{task.title}</bdi>
        </span>)}
        {!tasks.length&&<span className="caught-up"><CircleCheck size={24}/>{today.some(t=>t.done)?'همه انجام شدند':'کاری باقی نمونده'}</span>}
      </button>
    </div>
  </div>
}

export function DailySheet({data,open,close,urgent,active}:{
  data:SectionProps,open:OpenSheet,close:()=>void,urgent:boolean,active:boolean
}){
  const {work,still}=data
  const {day,system}=work.planner
  const {today,attention,events,pending}=agenda(work)
  const items=urgent?attention:today
  const title=urgent?'نیاز به پیگیری':'مرور روز'
  const voice=useVoice(active)
  const playing=voice.activity==='speaking'
  const summary=urgent?persian(attention.length)+' کار نیاز به پیگیری داره.':
    persian(events.length)+' رویداد و '+persian(pending.length)+' کار برای امروز مونده.'
  function when(item:Task){
    if(item.date<day)return labelDay(item.date,system)
    return item.start===undefined?'تمام روز':clockText(item.start)
  }
  const remaining=urgent?attention:[...events,...pending].sort((a,b)=>(a.start??1440)-(b.start??1440))
  const spoken=[summary,...remaining.slice(0,5).map(item=>when(item)+'، '+item.title)].join('، ')
  return <Layer title={title} close={close} className="daily-sheet" still={still}>
    <div className="brief-summary">
      <p>{items.length?summary:'برای امروز برنامه‌ای ثبت نکردی.'}</p>
      {!!items.length&&<button type="button" className="round" aria-label={playing?'توقف پخش':'پخش خلاصهٔ روز'}
        onClick={()=>playing?voice.cancel():voice.speak({kind:'calendar',text:summary,spoken,clip:'report'})}>
        {playing?<Square size={16} fill="currentColor"/>:<Volume2 size={20}/>}
      </button>}
    </div>
    {voice.error&&<p role="alert" className="voice-error">{voice.error}</p>}
    {items.map(item=><button type="button" className="brief-row" key={item.id}
      onClick={e=>open({type:'details',item},e.currentTarget)}>
      <span>{when(item)}</span><bdi>{item.title}</bdi>
      {item.done?<CircleCheck size={18} aria-label="انجام شد"/>:<ChevronLeft size={17}/>}
    </button>)}
    <button className="add-task" type="button" onClick={e=>open(newTask(day),e.currentTarget)}><Plus size={19}/>کار جدید</button>
  </Layer>
}

export function AppGrid({work,settings}:{work:Workspace,settings?:ReactNode}){
  const {display}=useAtmosphere()
  return <div className="app-grid">
    {tools.map(([section,Icon,detail])=>
      <button type="button" key={section} data-destination={section} onClick={()=>work.visit(section)}>
        <Icon size={25}/><strong>{titles[section]}</strong><span>{detail}</span>
      </button>)}
    <button type="button" onClick={()=>display(true)}><CloudSun size={25}/><strong>زمان و آب‌وهوا</strong><span>شهر و نور صفحه</span></button>
    {settings&&<div className="tools-profile"><Settings2 size={25}/>{settings}</div>}
  </div>
}
